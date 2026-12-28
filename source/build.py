import os

d = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(d, 'src')
dist = os.path.dirname(d)

read = lambda name: open(os.path.join(src, name), encoding='utf-8').read()

css = read('style.css')
tables = (
    read('tables.js').replace("if (typeof module !== 'undefined') module.exports = SALT_TABLES;", "")
    + '\n'
    + read('brines.js').replace("if (typeof module !== 'undefined') module.exports = T;", "").replace("require('./tables.js')", 'null')
    + '\n'
    + read('pipes.js').replace("if (typeof module !== 'undefined') module.exports = PIPE_TABLES;", "")
)
core = read('core.js')
app = read('app1.js') + '\n' + read('units.js') + '\n' + read('app2.js') + '\n' + read('app4.js') + '\n' + read('app5.js') + '\n' + read('app7.js') + '\n' + read('app8.js') + '\n' + read('app9.js') + '\n' + read('app10.js') + '\n' + read('app11.js') + '\n' + read('app12.js') + '\n' + read('app13.js') + '\n' + read('app14.js') + '\n' + read('app17.js') + '\n' + read('app15.js') + '\n' + read('app16.js') + '\n' + read('app6.js') + '\n' + read('app3.js')
t = read('index.template.html')
out = t.replace('/*CSS*/', css).replace('/*TABLES*/', tables).replace('/*CORE*/', core).replace('/*APP*/', app)
out_path = os.path.join(dist, 'index.html')
open(out_path, 'w', encoding='utf-8', newline='\n').write(out)
print(len(out), 'bytes ->', out_path)
