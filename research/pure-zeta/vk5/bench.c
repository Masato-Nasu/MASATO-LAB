#define _POSIX_C_SOURCE 200809L
#include <vulkan/vulkan.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#define REPS 3
#define CHECK(x) do{VkResult e=(x);if(e!=VK_SUCCESS){fprintf(stderr,"FAIL %s: %d\n",#x,e);return 1;}}while(0)
#ifdef CONTINUOUS
#include "continuous.h"
#endif
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec*1e-9;}
int main(int argc,char**argv){
 if(argc!=6){puts("usage: bench shader.spv count steps packed layoutMode");return 1;}
 uint32_t COUNT=(uint32_t)strtoul(argv[2],0,10),STEPS=(uint32_t)strtoul(argv[3],0,10),packed=(uint32_t)strtoul(argv[4],0,10),layoutMode=(uint32_t)strtoul(argv[5],0,10);
 if(!COUNT||COUNT>16384||!STEPS||STEPS>256||STEPS%32||packed>1||layoutMode>1)return 1;
 size_t INPUT_WORDS=(size_t)COUNT*5+(size_t)(layoutMode?COUNT:2)*STEPS*10,OUTPUT_WORDS=(size_t)COUNT*(packed?STEPS/32+5:STEPS*5);
 printf("CONFIG count=%u steps=%u packed=%u layout=%u\n",COUNT,STEPS,packed,layoutMode);
 VkInstance inst;VkInstanceCreateInfo ic={.sType=VK_STRUCTURE_TYPE_INSTANCE_CREATE_INFO};CHECK(vkCreateInstance(&ic,0,&inst));
 uint32_t n=0;CHECK(vkEnumeratePhysicalDevices(inst,&n,0));if(!n){puts("FAIL no Vulkan devices");return 1;}VkPhysicalDevice *devices=calloc(n,sizeof(*devices));if(!devices)return 1;CHECK(vkEnumeratePhysicalDevices(inst,&n,devices));
 VkPhysicalDevice phys=VK_NULL_HANDLE;uint32_t family=0;VkPhysicalDeviceProperties prop;
 for(uint32_t i=0;i<n&&!phys;i++){vkGetPhysicalDeviceProperties(devices[i],&prop);
#ifdef SOFTWARE_CHECK
 if(prop.deviceType!=VK_PHYSICAL_DEVICE_TYPE_CPU)continue;
 puts("SOFTWARE CHECK ONLY (CPU), no GPU benchmark");
#else
 if(prop.vendorID!=0x8086||prop.deviceType==VK_PHYSICAL_DEVICE_TYPE_CPU)continue;
#endif
 uint32_t nf=0;vkGetPhysicalDeviceQueueFamilyProperties(devices[i],&nf,0);VkQueueFamilyProperties *fs=calloc(nf,sizeof(*fs));if(!fs)return 1;vkGetPhysicalDeviceQueueFamilyProperties(devices[i],&nf,fs);for(uint32_t j=0;j<nf;j++)if(fs[j].queueCount&&(fs[j].queueFlags&VK_QUEUE_COMPUTE_BIT)){phys=devices[i];family=j;break;}free(fs);}
 free(devices);if(!phys){puts("FAIL no Intel hardware compute GPU (CPU fallback prohibited)");return 1;}vkGetPhysicalDeviceProperties(phys,&prop);printf("GPU: %s, vendor=0x%04x device=0x%04x\n",prop.deviceName,prop.vendorID,prop.deviceID);
 VkPhysicalDeviceFeatures available={0},enabled={0};vkGetPhysicalDeviceFeatures(phys,&available);printf("shaderInt64=%u\n",available.shaderInt64);if(1){if(!available.shaderInt64){puts("SKIP: shaderInt64 unavailable");vkDestroyInstance(inst,0);return 77;}enabled.shaderInt64=VK_TRUE;}
 float priority=1;VkDeviceQueueCreateInfo qc={.sType=VK_STRUCTURE_TYPE_DEVICE_QUEUE_CREATE_INFO,.queueFamilyIndex=family,.queueCount=1,.pQueuePriorities=&priority};VkDeviceCreateInfo dc={.sType=VK_STRUCTURE_TYPE_DEVICE_CREATE_INFO,.queueCreateInfoCount=1,.pQueueCreateInfos=&qc,.pEnabledFeatures=&enabled};VkDevice dev;CHECK(vkCreateDevice(phys,&dc,0,&dev));VkQueue queue;vkGetDeviceQueue(dev,family,0,&queue);
 VkDeviceSize bytes=(VkDeviceSize)(INPUT_WORDS+OUTPUT_WORDS)*4;VkBufferCreateInfo bc={.sType=VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO,.size=bytes,.usage=VK_BUFFER_USAGE_STORAGE_BUFFER_BIT,.sharingMode=VK_SHARING_MODE_EXCLUSIVE};if(bytes>prop.limits.maxStorageBufferRange){puts("SKIP buffer exceeds device limit");return 77;}VkBuffer buffer;CHECK(vkCreateBuffer(dev,&bc,0,&buffer));VkMemoryRequirements req;vkGetBufferMemoryRequirements(dev,buffer,&req);VkPhysicalDeviceMemoryProperties mp;vkGetPhysicalDeviceMemoryProperties(phys,&mp);uint32_t type=UINT32_MAX;for(uint32_t i=0;i<mp.memoryTypeCount;i++)if((req.memoryTypeBits&(1u<<i))&&(mp.memoryTypes[i].propertyFlags&(VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT|VK_MEMORY_PROPERTY_HOST_COHERENT_BIT))==(VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT|VK_MEMORY_PROPERTY_HOST_COHERENT_BIT)){type=i;break;}if(type==UINT32_MAX){puts("FAIL no coherent mapped memory");return 1;}
 VkMemoryAllocateInfo ma={.sType=VK_STRUCTURE_TYPE_MEMORY_ALLOCATE_INFO,.allocationSize=req.size,.memoryTypeIndex=type};VkDeviceMemory mem;CHECK(vkAllocateMemory(dev,&ma,0,&mem));CHECK(vkBindBufferMemory(dev,buffer,mem,0));void *mapped;CHECK(vkMapMemory(dev,mem,0,bytes,0,&mapped));uint32_t *data=mapped;
#ifdef CONTINUOUS
 if(COUNT!=LANES||STEPS!=TILE||packed||layoutMode!=1)return 1;
#else
 FILE *input=fopen("input.bin","rb"),*expected_file=fopen("expected.bin","rb");
 if(!input||!expected_file){puts("FAIL missing vectors");return 1;}
 uint32_t *expected=malloc((size_t)OUTPUT_WORDS*4);
 if(!expected||fread(data,4,INPUT_WORDS,input)!=INPUT_WORDS||fread(expected,4,OUTPUT_WORDS,expected_file)!=OUTPUT_WORDS){puts("FAIL vector size");return 1;}
 fclose(input);fclose(expected_file);
#endif
 VkDescriptorSetLayoutBinding bind={.binding=0,.descriptorType=VK_DESCRIPTOR_TYPE_STORAGE_BUFFER,.descriptorCount=1,.stageFlags=VK_SHADER_STAGE_COMPUTE_BIT};VkDescriptorSetLayoutCreateInfo lc={.sType=VK_STRUCTURE_TYPE_DESCRIPTOR_SET_LAYOUT_CREATE_INFO,.bindingCount=1,.pBindings=&bind};VkDescriptorSetLayout layout;CHECK(vkCreateDescriptorSetLayout(dev,&lc,0,&layout));VkPushConstantRange range={.stageFlags=VK_SHADER_STAGE_COMPUTE_BIT,.size=16};VkPipelineLayoutCreateInfo plc={.sType=VK_STRUCTURE_TYPE_PIPELINE_LAYOUT_CREATE_INFO,.setLayoutCount=1,.pSetLayouts=&layout,.pushConstantRangeCount=1,.pPushConstantRanges=&range};VkPipelineLayout pl;CHECK(vkCreatePipelineLayout(dev,&plc,0,&pl));
 FILE *f=fopen(argv[1],"rb");if(!f){puts("FAIL no shader");return 1;}fseek(f,0,SEEK_END);long len=ftell(f);rewind(f);if(len<=0||len%4)return 1;uint32_t *code=malloc((size_t)len);if(!code||fread(code,1,len,f)!=(size_t)len)return 1;fclose(f);VkShaderModuleCreateInfo sc={.sType=VK_STRUCTURE_TYPE_SHADER_MODULE_CREATE_INFO,.codeSize=(size_t)len,.pCode=code};VkShaderModule shader;CHECK(vkCreateShaderModule(dev,&sc,0,&shader));free(code);
 VkComputePipelineCreateInfo pc={.sType=VK_STRUCTURE_TYPE_COMPUTE_PIPELINE_CREATE_INFO,.stage={.sType=VK_STRUCTURE_TYPE_PIPELINE_SHADER_STAGE_CREATE_INFO,.stage=VK_SHADER_STAGE_COMPUTE_BIT,.module=shader,.pName="main"},.layout=pl};VkPipeline pipe;CHECK(vkCreateComputePipelines(dev,VK_NULL_HANDLE,1,&pc,0,&pipe));
 VkDescriptorPoolSize ps={.type=VK_DESCRIPTOR_TYPE_STORAGE_BUFFER,.descriptorCount=1};VkDescriptorPoolCreateInfo dp={.sType=VK_STRUCTURE_TYPE_DESCRIPTOR_POOL_CREATE_INFO,.maxSets=1,.poolSizeCount=1,.pPoolSizes=&ps};VkDescriptorPool pool;CHECK(vkCreateDescriptorPool(dev,&dp,0,&pool));VkDescriptorSetAllocateInfo da={.sType=VK_STRUCTURE_TYPE_DESCRIPTOR_SET_ALLOCATE_INFO,.descriptorPool=pool,.descriptorSetCount=1,.pSetLayouts=&layout};VkDescriptorSet set;CHECK(vkAllocateDescriptorSets(dev,&da,&set));VkDescriptorBufferInfo db={.buffer=buffer,.offset=0,.range=bytes};VkWriteDescriptorSet wr={.sType=VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET,.dstSet=set,.dstBinding=0,.descriptorCount=1,.descriptorType=VK_DESCRIPTOR_TYPE_STORAGE_BUFFER,.pBufferInfo=&db};vkUpdateDescriptorSets(dev,1,&wr,0,0);
 VkCommandPoolCreateInfo cp={.sType=VK_STRUCTURE_TYPE_COMMAND_POOL_CREATE_INFO,.queueFamilyIndex=family};VkCommandPool commands;CHECK(vkCreateCommandPool(dev,&cp,0,&commands));VkCommandBufferAllocateInfo ca={.sType=VK_STRUCTURE_TYPE_COMMAND_BUFFER_ALLOCATE_INFO,.commandPool=commands,.level=VK_COMMAND_BUFFER_LEVEL_PRIMARY,.commandBufferCount=1};VkCommandBuffer cmd;CHECK(vkAllocateCommandBuffers(dev,&ca,&cmd));VkCommandBufferBeginInfo cb={.sType=VK_STRUCTURE_TYPE_COMMAND_BUFFER_BEGIN_INFO};CHECK(vkBeginCommandBuffer(cmd,&cb));
 VkMemoryBarrier before={.sType=VK_STRUCTURE_TYPE_MEMORY_BARRIER,.srcAccessMask=VK_ACCESS_HOST_WRITE_BIT|VK_ACCESS_SHADER_WRITE_BIT,.dstAccessMask=VK_ACCESS_SHADER_READ_BIT|VK_ACCESS_SHADER_WRITE_BIT};vkCmdPipelineBarrier(cmd,VK_PIPELINE_STAGE_HOST_BIT|VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT,VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT,0,1,&before,0,0,0,0);
 vkCmdBindPipeline(cmd,VK_PIPELINE_BIND_POINT_COMPUTE,pipe);vkCmdBindDescriptorSets(cmd,VK_PIPELINE_BIND_POINT_COMPUTE,pl,0,1,&set,0,0);uint32_t params[4]={COUNT,STEPS,packed,layoutMode};vkCmdPushConstants(cmd,pl,VK_SHADER_STAGE_COMPUTE_BIT,0,16,params);vkCmdDispatch(cmd,(COUNT+63)/64,1,1);VkMemoryBarrier after={.sType=VK_STRUCTURE_TYPE_MEMORY_BARRIER,.srcAccessMask=VK_ACCESS_SHADER_WRITE_BIT,.dstAccessMask=VK_ACCESS_HOST_READ_BIT};vkCmdPipelineBarrier(cmd,VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT,VK_PIPELINE_STAGE_HOST_BIT,0,1,&after,0,0,0,0);CHECK(vkEndCommandBuffer(cmd));VkSubmitInfo submit={.sType=VK_STRUCTURE_TYPE_SUBMIT_INFO,.commandBufferCount=1,.pCommandBuffers=&cmd};
#ifdef CONTINUOUS
 int status=continuous(queue,&submit,data,INPUT_WORDS);
 if(status)return status;
#else
 double sum=0;for(int i=0;i<=REPS;i++){
 memset(data+INPUT_WORDS,0xa5,(size_t)OUTPUT_WORDS*4);
 double t=now();CHECK(vkQueueSubmit(queue,1,&submit,VK_NULL_HANDLE));CHECK(vkQueueWaitIdle(queue));double dt=now()-t;
 for(size_t j=0;j<OUTPUT_WORDS;j++)if(expected[j]!=data[INPUT_WORDS+j]){fprintf(stderr,"FAIL output word %zu round %d\n",j,i);return 2;}
 if(i){sum+=dt;printf("ROUND %d %.3f ms\n",i,dt*1000);}}
 printf("PASS: %u transitions per round, %d verified rounds, %s\n",COUNT*STEPS,REPS+1,packed?"packed output bits and final states":"all states");
#ifndef SOFTWARE_CHECK
 printf("GPU_FEEDBACK_STEPS_PER_SECOND %.0f (submit + completion; output writes included)\n",(double)COUNT*STEPS*REPS/sum);
 printf("FEEDBACK_ONLY_EQUIVALENT_MBPS %.6f (NOT full cipher throughput)\n",(double)COUNT*STEPS*REPS/sum/8e6);
#endif
 free(expected);
#endif
 vkDestroyCommandPool(dev,commands,0);vkDestroyDescriptorPool(dev,pool,0);vkDestroyPipeline(dev,pipe,0);vkDestroyShaderModule(dev,shader,0);vkDestroyPipelineLayout(dev,pl,0);vkDestroyDescriptorSetLayout(dev,layout,0);vkUnmapMemory(dev,mem);vkDestroyBuffer(dev,buffer,0);vkFreeMemory(dev,mem,0);vkDestroyDevice(dev,0);vkDestroyInstance(inst,0);return 0;
}
