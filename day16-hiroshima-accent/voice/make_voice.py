"""地名の声を作るスクリプト（アプリの動作には不要。地名を追加したときに使う）
準備: pip install --no-deps --target 作業フォルダ pyopenjtalk-plus numpy lameenc
実行: python -X utf8 -I make_voice.py 作業フォルダ ../data.js 出力フォルダ
      出力された mp3 を voice/ に置き、idx9.json の内容を index.js に反映する
音声合成そのままではアクセントの差が弱いため、拍ごとの高さを図のとおりに作り直している"""
import sys,os,types,re,json,time
R,DATA,OUT=sys.argv[1:4]; ONLY=[a for a in sys.argv[4:] if '/' not in a]; PART=[tuple(map(int,a.split('/'))) for a in sys.argv[4:] if '/' in a] ; sys.path.insert(0,R)
D=os.path.join(R,'pyopenjtalk')
pk=types.ModuleType('pyopenjtalk'); pk.__path__=[D]; sys.modules['pyopenjtalk']=pk
import numpy as np, lameenc
from pyopenjtalk.openjtalk import OpenJTalk
from pyopenjtalk.htsengine import HTSEngine
j=OpenJTalk(dn_mecab=os.path.join(D,'dictionary').encode())
h=HTSEngine(os.path.join(D,'htsvoice','mei_normal.htsvoice').encode()); SR=h.get_sampling_frequency()
h.add_half_tone(-3)
moras=lambda k:re.findall(r'.[ゃゅょ]?',k)
def pron(k):
    o='おこそとのほもよろごぞどぼぽょ'; u='うくすつぬふむゆるぐずづぶぷゅ'; e='えけせてねへめれげぜでべぺ'
    r=re.sub(f'(?<=[{o}])[おう]|(?<=[{u}])う|(?<=[{e}])[えい]','ー',k)
    if k in('ただのうみ','とものうら'): r=k   # 「の」と「う」は別の語なので伸ばさない
    return ''.join(chr(ord(c)+0x60) if 'ぁ'<=c<='ゖ' else c for c in r)
def feat(s,p,g,rd,pr,acc,n,flag):
    return dict(string=s,pos=p,pos_group1=g,pos_group2='一般',pos_group3='*',ctype='*',cform='*',orig=s,read=rd,pron=pr,acc=acc,mora_size=n,chain_rule='*',chain_flag=flag)
def synth(k,a):
    n=len(moras(k)); p=pron(k)
    fs=[feat(k,'名詞','固有名詞',p,p,a,n,-1)]   # 地名だけ（助詞は付けない）
    fs=j.set_unvoiced_vowel(fs) or fs
    lb=j.make_label(fs)
    h.synthesize_from_strings(lb); x=h.get_generated_speech().copy(); h.refresh()
    return x/32768,lb
def f0(x):
    t_=np.arange(-240,241); fir=np.sinc(t_*2*700/SR)*np.hamming(481); fir/=fir.sum()
    y=np.convolve(x,fir,'same')[::6]; sr=SR/6; N=int(.02*sr); lo,hi=int(sr/480),int(sr/140); out=[]
    for s in range(0,len(y)-N-hi,int(.005*sr)):
        p=y[s:s+N]; e0=(p*p).sum()
        if e0/N<.00002: out.append(np.nan); continue
        c=np.array([(p*y[s+L:s+L+N]).sum()/np.sqrt(e0*(y[s+L:s+L+N]**2).sum()+1e-9) for L in range(lo,hi)])
        if c.max()<.85: out.append(np.nan); continue
        q=int(np.nonzero((c>.93*c.max())&(c>=np.roll(c,1))&(c>=np.roll(c,-1)))[0][0]) if ((c>.93*c.max())&(c>=np.roll(c,1))&(c>=np.roll(c,-1))).any() else int(c.argmax())
        out.append(sr/(lo+q))
    F=np.array(out); G=F.copy()
    for i in range(len(F)):
        w=F[max(0,i-4):i+5]; w=w[~np.isnan(w)]
        G[i]=np.median(w) if len(w)>2 and not np.isnan(F[i]) else np.nan
    return G
HI,LO=6.0,0.0; BASE=205.; SLOW=1.13
def bounds(lb):
    """各拍の終わりの時刻。ラベルを途中まで合成したときの長さから求める"""
    pos=[int(m.group(1)) if (m:=re.search(r'/A:-?\d+\+(\d+)\+',l)) else 0 for l in lb]
    ends=[]
    for z in range(1,max(pos)+1):
        last=max(i for i,p in enumerate(pos) if p==z)
        h.synthesize_from_strings(lb[:last+1]); ends.append(len(h.get_generated_speech())); h.refresh()
    h.synthesize_from_strings(lb[:1]); b0=len(h.get_generated_speech()); h.refresh()
    return [b0]+ends
def phrase_levels(ph):
    out=[]
    for i,(k,a) in enumerate(ph):
        out+=[(HI if i==0 else HI-1) if ((z>0) if a==0 else (z==0) if a==1 else (0<z<a)) else LO for z in range(len(moras(k)))]
    return out
def target(a,n,B,N,ph=None):
    """5ms刻みの目標の高さ（Hz）：図の高低＋全体のゆるやかな下降"""
    T=np.arange(0,N,SR//200); z=np.clip(np.searchsorted(B,T,'right')-1,0,n-1)
    hi=(z>0) if a==0 else (z==0) if a==1 else ((z>0)&(z<a))
    v=np.where(hi,HI,LO).astype(float)
    if ph:   # 高い山が2つ以上ある語。2つめからは少し低くする
        v=np.array(phrase_levels(ph))[z]
    k=np.exp(-.5*(np.arange(-20,21)/5.)**2); k/=k.sum()
    v=np.convolve(np.pad(v,20,'edge'),k,'valid'); v=np.roll(v,3); v[:3]=v[3]
    v-=2.0*np.clip((T-B[0])/(B[-1]-B[0]),0,1)
    return BASE*2**(v/12)
def psola(x,F,tg):
    st=SR//200; N=len(x); mk=[];per=[];vo=[]; t=0
    at=lambda A,p:A[min(int(p/st),len(A)-1)]
    V=~np.isnan(F)
    while t<N-1:
        if at(V,t):
            P=SR/at(F,t); r=int(P*(.5 if not(vo and vo[-1]) else .15)); l=max(0,int(t)-r); q=l+int(x[l:int(t)+r+1].argmax())
            if mk and q<=mk[-1]: q=int(t)
            mk.append(q);per.append(P);vo.append(True); t=q+P
        else: mk.append(int(t));per.append(st);vo.append(False); t+=st
    mk=np.array(mk); y=np.zeros(int(N*SLOW)+4000); t=0.
    while t/SLOW<N-1:
        i=int(np.abs(mk-t/SLOW).argmin()); P=int(per[i]); 
        g0=max(0,mk[i]-P); g=x[g0:mk[i]+P]; w=np.hanning(2*P+1)[P-(mk[i]-g0):][:len(g)]
        o=int(t)-(mk[i]-g0); 
        if o<0: g=g[-o:];w=w[-o:];o=0
        y[o:o+len(g)]+=g*w
        t+=SR/at(tg,mk[i]) if vo[i] else P
    return y[:int(N*SLOW)]
PH={k:json.loads(v) for k,v in re.findall(r'kana: "(.*?)",[^\n]*?accentPhrases: (\[\[.*?\]\])',open(DATA,encoding='utf-8').read())}
rows=re.findall(r'kanji: "(.*?)", kana: "(.*?)", accentPattern: (\d+)',open(DATA,encoding='utf-8').read())
kanas=list(dict.fromkeys(r[1] for r in rows)); used={(k,int(a)) for _,k,a in rows}
if ONLY: kanas=[k for k in kanas if k in ONLY]
os.makedirs(OUT,exist_ok=True); idx={};tot=0;cnt=0;rep=[];t0=time.time()
for i,k in enumerate(kanas):
    n=len(moras(k)); idx[k]=f'{i+1:03d}'
    if PART and i%PART[0][1]!=PART[0][0]: continue
    for a in [*range(n+1),*(['p'] if k in PH else [])]:
        ph=PH[k] if a=='p' else None
        x,lb=synth(k,n if ph else a); B=bounds(lb)
        F0=f0(x); x=psola(x,F0,target(n if ph else a,n,B,len(x),ph)); B=[int(q*SLOW) for q in B]
        F=12*np.log2(f0(x)/BASE); P=[]
        for z in range(n):
            q0,q1=B[z],B[z+1]; w=F[int((q0+.45*(q1-q0))/240):int((q0+.95*(q1-q0))/240)]
            P.append(float(np.median(w[~np.isnan(w)])) if (~np.isnan(w)).sum()>2 else None)
        P=[None if q is None else q+2.0*(z+.7)/n for z,q in enumerate(P)]   # ゆるやかな下降の分を戻す
        want=[v>3 for v in phrase_levels(ph)] if ph else [(z>0) if a==0 else (z==0) if a==1 else (0<z<a) for z in range(n)]
        good=all(q is None or (q>3)==w for q,w in zip(P,want))
        rep.append((k,a,n,0,0,good,P))
        x=x[max(0,B[0]-int(.05*SR)):B[-1]+int(.05*SR)]; e=int(.01*SR); x[:e]*=np.linspace(0,1,e); x[-e:]*=np.linspace(1,0,e)
        # 48kHz→24kHz（簡単な低域フィルタ）。音量をそろえる
        t_=np.arange(-32,33); fir=np.sinc(t_/2.1)*np.hamming(65); fir/=fir.sum()
        y=np.convolve(x,fir,'same')[::2]; y=y/np.abs(y).max()*.85
        enc=lameenc.Encoder(); enc.set_bit_rate(48); enc.set_in_sample_rate(SR//2); enc.set_channels(1); enc.set_quality(2); enc.silence()
        b=enc.encode((y*32767).astype(np.int16).tobytes())+enc.flush()
        open(f'{OUT}/{idx[k]}-{a}.mp3','wb').write(b); tot+=len(b);cnt+=1
json.dump(idx,open(f'idx{PART[0][0] if PART else 9}.json','w',encoding='utf-8'),ensure_ascii=False)
json.dump([[*r[:3],*map(float,r[3:5]),r[5],r[6]] for r in rep],open(f'rep{PART[0][0] if PART else 9}.json','w',encoding='utf-8'),ensure_ascii=False)
print(SR,cnt,'files',round(tot/1e6,2),'MB',round(time.time()-t0,1),'s')
for r in rep:
    if ONLY or not r[5]: print('OK' if r[5] else 'NG',r[0],r[1],[None if q is None else round(q,1) for q in r[6]])
print('一致',sum(r[5] for r in rep),'/',len(rep),'測れなかった拍',sum(q is None for r in rep for q in r[6]))
