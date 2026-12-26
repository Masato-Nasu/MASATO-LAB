// Surface masks based on the designer's MAZZ MIDSHIP front and rear CG.
// The rear is one continuous red band, not segmented tail-light clusters.
import * as T from './three.module.min.js';
function localCoordinates(shader){
 shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMazzLocal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMazzLocal=position;');
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMazzLocal;');
}
export function bodyMaterial(color){
 const brake={value:0};
 const m=new T.MeshPhysicalMaterial({color,metalness:.23,roughness:.24,clearcoat:1,clearcoatRoughness:.14,envMapIntensity:1.0,side:T.DoubleSide});
 m.userData.brake=brake;
 m.onBeforeCompile=shader=>{
  localCoordinates(shader);shader.uniforms.uMazzBrake=brake;
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float uMazzBrake;').replace('#include <color_fragment>',`#include <color_fragment>
   float mx=abs(vMazzLocal.x), my=vMazzLocal.y, mz=vMazzLocal.z;
   // Full-width wraparound light ribbon on the actual body mesh; amber outer tips.
   float rearCut=2.11-.24*pow(clamp(mx,0.,1.1),3.);
   float rearLow=.785+.043*smoothstep(.92,1.07,mx);
   float rearHigh=.961-.036*smoothstep(.94,1.07,mx);
   float rear=smoothstep(rearCut-.006,rearCut+.006,mz)*smoothstep(rearLow-.004,rearLow+.004,my)*(1.-smoothstep(rearHigh-.004,rearHigh+.004,my));
   float amber=smoothstep(.82,.835,mx);
   vec3 rearColor=mix(vec3(.92,.004,.006),vec3(1.,.48,.004),amber);
   float front=(1.-smoothstep(-1.91-.1*(1.-mx),-1.89-.1*(1.-mx),mz))*smoothstep(.68,.69,my)*(1.-smoothstep(.84,.85,my));
   vec3 frontColor=mix(vec3(.91,.95,1.),vec3(1.,.51,.008),smoothstep(.82,.835,mx));
   float panel=smoothstep(2.045,2.06,mz)*(1.-smoothstep(.42,.46,mx))*smoothstep(.43,.46,my)*(1.-smoothstep(.67,.70,my));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.014,.016),panel);
   diffuseColor.rgb=mix(diffuseColor.rgb,rearColor,rear);
   diffuseColor.rgb=mix(diffuseColor.rgb,frontColor,front);
  `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=rear*rearColor*(.33+uMazzBrake*1.35*(1.-amber));
   totalEmissiveRadiance+=front*frontColor*.12;
  `);
 };
 m.customProgramCacheKey=()=> 'mazz-cg-body-v3';
 return m;
}
export function canopyMaterial(color){
 const m=new T.MeshPhysicalMaterial({color,metalness:.25,roughness:.19,clearcoat:1,clearcoatRoughness:.14,envMapIntensity:.9,side:T.DoubleSide});
 m.onBeforeCompile=shader=>{localCoordinates(shader);shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float x=abs(vMazzLocal.x),y=vMazzLocal.y,z=vMazzLocal.z;
   // White roof, A/B pillars; black windscreen, rear window and side windows.
   float roofLine=1.445-.11*smoothstep(.46,.78,x);
   float top=smoothstep(roofLine-.014,roofLine+.014,y)*smoothstep(-.43,-.29,z)*(1.-smoothstep(.84,.96,z));
   float wind=smoothstep(-1.12,-1.08,z)*(1.-smoothstep(-.32,-.23,z))*(1.-smoothstep(.61,.69,x))*smoothstep(.91,.96,y);
   float rear=smoothstep(.78,.88,z)*(1.-smoothstep(1.28,1.32,z))*(1.-smoothstep(.56,.66,x))*smoothstep(.96,1.03,y);
   float side=smoothstep(.53,.63,x)*smoothstep(-.75,-.61,z)*(1.-smoothstep(.78,.93,z))*smoothstep(.96,1.025,y);
   float glass=clamp(max(max(wind,rear),side)*(1.-top),0.,1.);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.014,.018,.021),glass);
  `);};
 m.customProgramCacheKey=()=> 'mazz-cg-canopy-v3';return m;
}
