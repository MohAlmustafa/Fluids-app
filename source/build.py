import re,sys
d='/home/claude/dfapp/'
css=open(d+'src/style.css').read()
tables=open(d+'src/tables.js').read().replace("if (typeof module !== 'undefined') module.exports = SALT_TABLES;","")+'\n'+open(d+'src/pipes.js').read().replace("if (typeof module !== 'undefined') module.exports = PIPE_TABLES;","")
core=open(d+'src/core.js').read()
app=open(d+'src/app1.js').read()+'\n'+open(d+'src/app2.js').read()+'\n'+open(d+'src/app4.js').read()+'\n'+open(d+'src/app3.js').read()
t=open(d+'src/index.template.html').read()
out=t.replace('/*CSS*/',css).replace('/*TABLES*/',tables).replace('/*CORE*/',core).replace('/*APP*/',app)
open(d+'dist/index.html','w').write(out)
print(len(out),'bytes')
