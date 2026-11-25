"""Generate three AI foley sources, then build the pinball event sound bank.

Requires Python 3 and numpy. Uses the official public Stable Audio 3 Gradio API.
Requests are sequential. Quota/authentication errors stop generation; no limits
are bypassed. Checked-in originals allow rebuilding without network or inference.
"""
from pathlib import Path
import hashlib,json,math,runpy,urllib.request
ROOT=Path(__file__).resolve().parents[1]
BASE='https://stabilityai-stable-audio-3.hf.space'
SOURCE=ROOT/'art/pinball-sounds/ai'


def main():
    SOURCE.mkdir(parents=True,exist_ok=True)
    prompts=json.loads((ROOT/'scripts/pinball-sound-prompts.json').read_text(encoding='utf-8-sig'))[:3]
    provenance=SOURCE/'provenance.json'
    receipts=json.loads(provenance.read_text(encoding='utf-8')) if provenance.exists() else []
    for index,item in enumerate(prompts):
        destination=SOURCE/f'{item["id"]}.wav'
        if destination.exists():continue
        seed=7711+index
        payload={'data':['small-sfx',item['prompt'],max(1,math.ceil(item['duration']+.25)),8,1.0,'pingpong',seed]}
        request=urllib.request.Request(BASE+'/gradio_api/call/infer',data=json.dumps(payload).encode(),headers={'Content-Type':'application/json'})
        with urllib.request.urlopen(request,timeout=25) as response:result=json.load(response)
        event=None
        with urllib.request.urlopen(BASE+'/gradio_api/call/infer/'+result['event_id'],timeout=55) as response:
            for line in response:
                value=line.decode().strip()
                if value.startswith('event: '):event=value[7:]
                if value.startswith('data: ') and event=='error':raise RuntimeError(value)
                if value.startswith('data: ') and event=='complete':
                    output=json.loads(value[6:])[0]
                    with urllib.request.urlopen(output['url'],timeout=25) as audio:destination.write_bytes(audio.read())
                    break
        if not destination.exists():raise RuntimeError('Generation did not return an audio file')
        receipts.append({'id':item['id'],'model':'stabilityai/stable-audio-3-small-sfx','seed':seed,
            'eventId':result['event_id'],'sha256':hashlib.sha256(destination.read_bytes()).hexdigest(),
            'provider':'https://huggingface.co/spaces/stabilityai/stable-audio-3','prompt':item['prompt']})
        provenance.write_text(json.dumps(receipts,indent=2)+'\n',encoding='utf-8')
    runpy.run_path(str(ROOT/'scripts/build-pinball-sound-bank.py'),run_name='__main__')


if __name__=='__main__':main()
