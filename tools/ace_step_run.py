"""ACE-Step 1.5 本地推理入口：被插件用 python 调用。
用法：
  python ace_step_run.py --model DIR --prompt "..." --out out.wav
可选：--lyrics 文本 --duration 10 --steps 8 --keyscale "C major" --seed 42
输出：最后一行打印 JSON 结果（ok/out/seconds），便于宿主解析。
"""
import argparse
import json
import os
import sys
import time


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument('--model', required=True)
    parser.add_argument('--prompt', required=True)
    parser.add_argument('--lyrics', default='')
    parser.add_argument('--out', required=True)
    parser.add_argument('--duration', type=float, default=10.0)
    parser.add_argument('--steps', type=int, default=8)
    parser.add_argument('--keyscale', default='C major')
    parser.add_argument('--timesignature', default='4')
    parser.add_argument('--seed', type=int, default=42)
    args = parser.parse_args()

    result = {'ok': False}
    started = time.time()
    try:
        import torch
        from diffusers import AceStepPipeline
        import soundfile as sf

        device = 'cuda' if torch.cuda.is_available() else 'cpu'
        dtype = torch.float32 if device == 'cpu' else torch.bfloat16
        pipe = AceStepPipeline.from_pretrained(os.path.abspath(args.model), torch_dtype=dtype)
        pipe = pipe.to(device)
        try:
            pipe.set_progress_bar_config(disable=True)
        except Exception:
            pass

        generator = torch.Generator(device=device).manual_seed(args.seed)
        kwargs = dict(
            prompt=args.prompt,
            audio_duration=float(args.duration),
            num_inference_steps=int(args.steps),
            generator=generator,
        )
        if args.lyrics.strip():
            kwargs['lyrics'] = args.lyrics
        # 元数据字段在部分版本里叫法不同，逐个尝试
        for key, value in (('keyscale', args.keyscale), ('timesignature', args.timesignature)):
            try:
                kwargs[key] = value
            except Exception:
                pass

        output = pipe(**kwargs)
        audio = output.audios[0]
        if hasattr(audio, 'detach'):
            audio = audio.detach().cpu().float().numpy()
        if getattr(audio, 'ndim', 2) > 1:
            audio = audio.T  # (channels, samples) -> (samples, channels)
        sample_rate = int(getattr(pipe, 'sample_rate', 48000) or 48000)
        sf.write(args.out, audio, sample_rate)
        result.update({'ok': True, 'out': args.out, 'seconds': round(time.time() - started, 1), 'sampleRate': sample_rate, 'device': device})
    except Exception as error:  # noqa: BLE001
        result.update({'ok': False, 'error': f'{type(error).__name__}: {error}', 'seconds': round(time.time() - started, 1)})
    print(json.dumps(result, ensure_ascii=False))
    return 0 if result.get('ok') else 1


if __name__ == '__main__':
    sys.exit(main())
