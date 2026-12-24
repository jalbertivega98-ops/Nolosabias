import json, sys, numpy as np, subprocess
from faster_whisper import WhisperModel
a = subprocess.run(['ffmpeg','-loglevel','error','-i',sys.argv[1],'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout
audio = np.frombuffer(a, np.float32)
m = WhisperModel('small', device='cpu', compute_type='int8')
segs, _ = m.transcribe(audio, language='es', word_timestamps=True, beam_size=5)
W = [{'w': w.word.strip(), 's': round(w.start,3), 'e': round(w.end,3)} for s in segs for w in s.words]
json.dump(W, open(sys.argv[2],'w'), ensure_ascii=False)
print(' '.join(f"{x['w']}@{x['s']}" for x in W))
