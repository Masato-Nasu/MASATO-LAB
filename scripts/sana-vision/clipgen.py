"""TinyCLIP(手動/自動プルーニング)と標準CLIPのViTを形状から復元する最小実装"""
import torch,torch.nn as nn,torch.nn.functional as F
def load_sd(f):
    try:c=torch.load(f,map_location='cpu',weights_only=True)
    except Exception:
        import pickle,types
        class U(pickle.Unpickler):
            def find_class(self,m,n):
                if (m,n)in{('collections','OrderedDict'),('torch._utils','_rebuild_tensor_v2')} or (m=='torch' and n.endswith('Storage')):return super().find_class(m,n)
                raise pickle.UnpicklingError(f'blocked {m}.{n}')
        pm=types.ModuleType('restricted');pm.__dict__.update({k:getattr(pickle,k) for k in dir(pickle)});pm.Unpickler=U
        def _l(fh,**k):return U(fh,**k).load()
        pm.load=_l;c=torch.load(f,map_location='cpu',weights_only=False,pickle_module=pm)
    s=c.get('state_dict',c);o={}
    for k,v in s.items():
        for p in('module.','_image_encoder.','_text_encoder.','image_encoder_without_ddp.','text_encoder_without_ddp.','_logit_scale.'):k=k.replace(p,'')
        o[k]=v.float() if v.is_floating_point() else v
    return o
class Attn(nn.Module):
    def __init__(s,w,q,h):
        super().__init__();s.h=h;s.q=q;s.qkv=nn.Linear(w,3*q);s.out=nn.Linear(q,w)
    def forward(s,x,mask=None):
        B,N,_=x.shape;q,k,v=s.qkv(x).chunk(3,-1);d=s.q//s.h
        q,k,v=[t.reshape(-1,N,s.h,d).transpose(1,2) for t in(q,k,v)]
        a=(q@k.transpose(-1,-2))*(d**-.5)
        if mask is not None:a=a+mask
        return s.out((a.softmax(-1)@v).transpose(1,2).reshape(-1,N,s.q))
class Block(nn.Module):
    def __init__(s,sd,p,quick):
        super().__init__();w=sd[p+'ln_1.weight'].numel();q=sd[p+'attn.in_proj_weight'].shape[0]//3;m=sd[p+'mlp.c_fc.weight'].shape[0]
        s.ln1=nn.LayerNorm(w);s.at=Attn(w,q,max(1,q//64));s.ln2=nn.LayerNorm(w);s.f1=nn.Linear(w,m);s.f2=nn.Linear(m,w);s.quick=quick
        g=lambda k:sd[p+k]
        s.load_state_dict({'ln1.weight':g('ln_1.weight'),'ln1.bias':g('ln_1.bias'),'at.qkv.weight':g('attn.in_proj_weight'),'at.qkv.bias':g('attn.in_proj_bias'),'at.out.weight':g('attn.out_proj.weight'),'at.out.bias':g('attn.out_proj.bias'),'ln2.weight':g('ln_2.weight'),'ln2.bias':g('ln_2.bias'),'f1.weight':g('mlp.c_fc.weight'),'f1.bias':g('mlp.c_fc.bias'),'f2.weight':g('mlp.c_proj.weight'),'f2.bias':g('mlp.c_proj.bias')})
    def forward(s,x,mask=None):
        x=x+s.at(s.ln1(x),mask);y=s.f1(s.ln2(x));y=y*torch.sigmoid(1.702*y) if s.quick else F.gelu(y);return x+s.f2(y)
def nl(sd,p):return sorted({int(k[len(p):].split('.')[0]) for k in sd if k.startswith(p) and k.endswith('ln_1.weight')})
class Vision(nn.Module):
    def __init__(s,sd,quick):
        super().__init__();c=sd['visual.conv1.weight'];s.conv=nn.Conv2d(3,c.shape[0],c.shape[2],c.shape[2],bias=False);s.conv.weight.data=c
        s.cls=nn.Parameter(sd['visual.class_embedding'][None,None]);s.pos=nn.Parameter(sd['visual.positional_embedding'][None])
        w=c.shape[0];s.pre=nn.LayerNorm(w);s.post=nn.LayerNorm(w)
        for a,b in((s.pre,'ln_pre'),(s.post,'ln_post')):a.weight.data=sd[f'visual.{b}.weight'];a.bias.data=sd[f'visual.{b}.bias']
        P='visual.transformer.resblocks.';s.b=nn.ModuleList(Block(sd,f'{P}{i}.',quick) for i in nl(sd,P));s.proj=nn.Parameter(sd['visual.proj'])
    def forward(s,x):
        x=s.conv(x).flatten(2).transpose(1,2);x=torch.cat([s.cls.expand(x.shape[0],-1,-1),x],1)+s.pos;x=s.pre(x)
        for b in s.b:x=b(x)
        x=s.post(x[:,0])@s.proj;return x/x.norm(dim=-1,keepdim=True)
class Text(nn.Module):
    def __init__(s,sd,quick):
        super().__init__();s.e=nn.Embedding.from_pretrained(sd['token_embedding.weight']);s.pos=sd['positional_embedding']
        P='transformer.resblocks.';s.b=nn.ModuleList(Block(sd,f'{P}{i}.',quick) for i in nl(sd,P));w=s.pos.shape[1]
        s.ln=nn.LayerNorm(w);s.ln.weight.data=sd['ln_final.weight'];s.ln.bias.data=sd['ln_final.bias'];s.p=sd['text_projection'];s.m=torch.full((77,77),float('-inf')).triu(1)
    def forward(s,t):
        x=s.e(t)+s.pos
        for b in s.b:x=b(x,s.m)
        x=s.ln(x)[torch.arange(len(t)),t.argmax(-1)]@s.p;return x/x.norm(dim=-1,keepdim=True)
