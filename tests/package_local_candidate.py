"""Create a reproducible local, offline candidate ZIP. No distribution or network access.
Refs in the selected bilingual documents are ordinary user-opened links, not assets.
"""
from pathlib import Path
import argparse, hashlib, json, zipfile
ROOT=Path(__file__).resolve().parents[1]
def digest(b):return hashlib.sha256(b).hexdigest()
def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('html',type=Path);cli.add_argument('output_zip',type=Path);kinds=cli.add_mutually_exclusive_group();kinds.add_argument('--pharmacology',action='store_true');kinds.add_argument('--biventricular',action='store_true')
    args=cli.parse_args()
    if args.output_zip.exists():raise SystemExit('Choose a new output ZIP path')
    product=args.html.read_bytes()
    marker=(b'V2 \xc2\xb7 BIVENTRICULAR CANDIDATE' if args.biventricular else b'V2 \xc2\xb7 RX CANDIDATE' if args.pharmacology else b'V2 \xc2\xb7 CANDIDATE')
    if marker not in product or b'const beatWorkerSource=' not in product:
        raise ValueError('Not the local integrated offline candidate')
    # Use ASCII archive names for older unzip tools. Keep the original HTML contents byte-exact.
    top=('Heart-Dynamics-V2-Biventricular-Candidate.html' if args.biventricular else 'Heart-Dynamics-V2-Pharmacology-Candidate.html' if args.pharmacology else 'Heart-Dynamics-V2-Candidate.html')
    files={top:product,'LICENSE':(ROOT/'LICENSE').read_bytes(),'NOTICE.md':(ROOT/'NOTICE.md').read_bytes()}
    for fp in sorted((ROOT/'licenses').rglob('*')):
        if fp.is_file():files[fp.relative_to(ROOT).as_posix()]=fp.read_bytes()
    guide='docs/V2_IMPROVEMENT_CANDIDATE.md';docs=[guide,'docs/CORONARY_LAB_CANDIDATE.md','docs/DOPPLER_LAB.md','docs/OPTIONAL_BIVENTRICULAR_MECHANICS.md','docs/S2_BREATHING_CANDIDATE.md','docs/CANDIDATE_NUMERICAL_DEVICE_QA.md']
    if args.pharmacology or args.biventricular:
        guide='docs/V2_PHARMACOLOGY_CANDIDATE.md';docs.extend([guide,'docs/BETA_BLOCKER_LAB.md','docs/RECEPTOR_INTRINSIC_EFFICACY.md','docs/RX_DOSE_RANGE_CANDIDATE.md'])
    if args.biventricular:
        guide='docs/V2_BIVENTRICULAR_CANDIDATE.md';docs.extend([guide,'docs/default-mechanics-final.json'])
        for fp in sorted((ROOT/'docs').glob('*.md')):
            if any(t in fp.name.lower() for t in ('acoustic_window','adult_variant','adult_physiology_variant','default_mechanics','biventricular_default')):
                rel=fp.relative_to(ROOT).as_posix()
                if rel not in docs:docs.append(rel)
    for rel in docs:files[rel]=(ROOT/rel).read_bytes()
    for fp in sorted((ROOT/'docs'/'verification'/'candidate').glob('*')):
        if fp.is_file() and fp.suffix in {'.json','.md'}:files[fp.relative_to(ROOT).as_posix()]=fp.read_bytes()
    if args.pharmacology or args.biventricular:
        for fp in sorted((ROOT/'docs'/'verification'/'pharmacology').glob('*')):
            if fp.is_file() and fp.suffix in {'.json','.md','.txt'}:files[fp.relative_to(ROOT).as_posix()]=fp.read_bytes()
    if args.biventricular:
        for fp in sorted((ROOT/'docs'/'verification'/'biventricular').glob('*')):
            if fp.is_file() and fp.suffix in {'.json','.md','.txt'}:files[fp.relative_to(ROOT).as_posix()]=fp.read_bytes()
    sha=digest(product)
    if sha.encode('ascii') not in files[guide]:raise ValueError('Integration report must identify the actual HTML')
    files['START-HERE.md']=('''# 心脏动力学 · 本地改进候选 / Heart Dynamics · Local candidate

解压后用支持 WebGL 2 的浏览器打开 **Heart-Dynamics-V2-Candidate.html**。默认方程和画质沿用正式 V2，新增实验按需启用。不需要服务器、账号或网络。浏览器/操作系统的本地文件政策可能限制预览，尤其是在移动端。请在支持的浏览器中打开，不要作为静态文本预览。此包没有改动公开网页，不含真实患者数据或临床验证。

After extraction, open **Heart-Dynamics-V2-Candidate.html** in a WebGL 2-capable browser. The original V2 remains the baseline; new experiments are opt-in. No account, web server or network required by the model. Some file viewers (particularly on phones) cannot execute local JavaScript; use a capable browser, not a static document preview. This package does not change the public website and contains no patient data or clinical validation claims.

[试用入口、改动清单、实际验收与限制 / Quick guide, changes, actual checks and limitations](docs/V2_IMPROVEMENT_CANDIDATE.md)

SHA-256 (HTML): '''+sha+'\n').encode('utf8')
    if args.pharmacology:
        files['START-HERE.md']=files['START-HERE.md'].decode('utf8').replace('本地改进候选','本地药理扩展候选').replace('Local candidate','Local pharmacology candidate').replace('Heart-Dynamics-V2-Candidate.html',top).replace('docs/V2_IMPROVEMENT_CANDIDATE.md',guide).encode('utf8')
    if args.biventricular:
        files['START-HERE.md']=files['START-HERE.md'].decode('utf8').replace('本地改进候选','本地双室默认耦合候选').replace('Local candidate','Local biventricular candidate').replace('Heart-Dynamics-V2-Candidate.html',top).replace('默认方程和画质沿用正式 V2，新增实验按需启用。','正常主循环默认启用心包约束及室间隔传力，两个高级开关可分别关闭；成人变异和声窗可选。模型质量不变。').replace('The original V2 remains the baseline; new experiments are opt-in.','Normal mechanics now include both pericardial restraint and septal transfer by default. The independent advanced switches are for comparison; acoustic-window and adult-variation labs remain opt-in. Visual detail is retained.').replace('docs/V2_IMPROVEMENT_CANDIDATE.md',guide).encode('utf8')
    files['SHA256SUMS.txt']=(''.join(digest(raw)+'  '+key+'\n' for key,raw in sorted(files.items()))).encode('utf8')
    args.output_zip.parent.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(args.output_zip,'x') as z:
        for key,raw in sorted(files.items()):
            info=zipfile.ZipInfo(key,date_time=(2026,12,24,0,0,0));info.create_system=3;info.external_attr=0o100644<<16
            z.writestr(info,raw,compress_type=zipfile.ZIP_DEFLATED,compresslevel=8)
    with zipfile.ZipFile(args.output_zip,'r') as z:
        if z.testzip() is not None or set(z.namelist())!=files.keys() or any(z.read(k)!=v for k,v in files.items()):raise ValueError('ZIP verification failed')
    print(json.dumps({'zip':str(args.output_zip.resolve()),'bytes':args.output_zip.stat().st_size,'sha256':digest(args.output_zip.read_bytes()),'htmlSha256':sha,'verifiedMembers':len(files)},ensure_ascii=False))
if __name__=='__main__':main()
