const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('./www/core.js');

test('all four Bermooda modes map to local engines',()=>{
  assert.equal(C.route('سلام','bermooda-hi'),'hi');
  assert.equal(C.route('یک سایت با HTML بساز','bermooda-code'),'code');
  assert.equal(C.route('یک تصویر دریا بساز','bermooda-picture'),'picture');
  assert.equal(C.route('از ژنتیک سؤال بساز','bermooda-ask'),'ask');
});

test('auto routing recognizes picture, code, ask and general requests',()=>{
  assert.equal(C.route('یک لوگو بساز','auto'),'picture');
  assert.equal(C.route('یک تابع پایتون بنویس','auto'),'code');
  assert.equal(C.route('برای فصل ژنتیک سوال طراحی کن','auto'),'ask');
  assert.equal(C.route('سلام، حالت چطوره؟','auto'),'hi');
});

test('local model aliases are distinct Bermooda names',()=>{
  assert.equal(C.LOCAL_MODELS.hi,'bermooda-hi');
  assert.equal(C.LOCAL_MODELS.code,'bermooda-code');
  assert.equal(C.LOCAL_MODELS.ask,'bermooda-ask');
  assert.match(C.LOCAL_MODELS.picture,/ComfyUI/);
});

test('Ask gets subject-specific system prompt and only Ask history',()=>{
  const history=[
    {role:'user',text:'old general',model:'hi'},
    {role:'user',text:'طراحی سؤال از ژنتیک',model:'ask'}
  ];
  const messages=C.buildLocalMessages('ask',history,{subject:'biology',grade:'12',type:'multiple',difficulty:'hard',count:8,topic:'ژنتیک',includeAnswers:true});
  assert.equal(messages[0].role,'system');
  assert.match(messages[0].content,/زیست‌شناسی/);
  assert.match(messages[0].content,/ژنتیک/);
  assert.equal(messages.length,2);
  assert.equal(messages[1].content,'طراحی سؤال از ژنتیک');
});

test('history is filtered to selected local engine',()=>{
  const messages=C.buildLocalMessages('code',[
    {role:'user',text:'سلام',model:'hi'},
    {role:'user',text:'باگ را اصلاح کن',model:'code'}
  ]);
  assert.equal(messages.length,2);
  assert.equal(messages[1].content,'باگ را اصلاح کن');
  assert.match(messages[0].content,/مهندس نرم‌افزار/);
});

test('Ask prompt clamps question count and discloses source-access limits',()=>{
  const p=C.buildAskSystem({count:1000,includeAnswers:false,subject:'literature'});
  assert.match(p,/تعداد سؤال: 30/);
  assert.match(p,/ادبیات فارسی/);
  assert.match(p,/پاسخ‌نامه و توضیح: خیر/);
  assert.match(p,/دسترسی خودکار به وب‌سایت‌ها/);
});

test('code blocks parser preserves code and prose',()=>{
  assert.deepEqual(C.blocks('متن\n```js\nconsole.log(1)\n```').map(x=>x.code),[false,true]);
});
