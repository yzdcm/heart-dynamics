"""Crop, filter and retime the private Sound transient, then embed a small PCM clip."""
from pathlib import Path
from scipy.io import wavfile
from scipy import signal
from numpy import mean,abs,argmax,clip,fft,int16,arange
import numpy as np,base64
p=Path(__file__).resolve().parents[1]
f,x=wavfile.read(next((p.parent/'原始素材').glob('*.wav')))
assert f==48000 and x.shape==(f,2)
y=mean(x.astype(float),axis=1)
y=signal.sosfiltfilt(signal.butter(4,[37,93],fs=f,btype='bandpass',output='sos'),y)
peak=argmax(abs(y))
# A 47.5 ms crop replayed at half speed. No added oscillators or heart sounds.
z=y[peak-684:peak+1596]
z=z*signal.windows.tukey(len(z),.4)
z=z/max(abs(z))
print('Duration, peak spectral band and headroom',len(z)/24000,argmax(abs(fft.rfft(z,24000))),max(abs(z)))
wavfile.write(p.parent/'qa/s3.wav',24000,(z*29500).astype(int16))
pcm=base64.b64encode((z*32760).astype('<i2').tobytes()).decode()
s="""// Edited, isolated teaching transient from Sound. 24 kHz mono signed PCM.
function s3Sample(){
 const raw=atob('"""+pcm+"""'),a=new Float32Array(raw.length/2);
 for(let i=0;i<a.length;i++)a[i]=.155*((raw.charCodeAt(2*i)+256*raw.charCodeAt(2*i+1))<<16>>16)/32768;
 return a
}
"""
(p/'src/audio/s3-sample.js').write_text(s,encoding='utf8')

