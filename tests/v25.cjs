const fs=require('fs'),root=require('path').resolve(__dirname,'..')
process.chdir(root)
const read=f=>fs.readFileSync(f,'utf8')
const files=JSON.parse(read('manifest.json')).worker_parts.slice(0,-1).concat(['src/physiology/rest-reference.js','src/physiology/experiment-state.js'])
const src=files.map(read).join('\n')+'\nconst state={dominance:0};\n'
const extra=process.argv.slice(2).map(read).join('\n')
new Function('require','process',src+extra)(require,process)

