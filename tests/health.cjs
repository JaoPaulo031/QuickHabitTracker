const assert=require('node:assert/strict');const {sleepMinutes,latest}=require(require('node:path').join(process.argv[2],'healthMath.js'));
const a=Date.parse('2026-11-28T00:00:00Z');const date=m=>new Date(a+m*60000).toISOString();
assert.equal(sleepMinutes([{value:'ASLEEP',startDate:date(0),endDate:date(60)},{value:'CORE',startDate:date(30),endDate:date(90)},{value:'INBED',startDate:date(0),endDate:date(120)}],a,a+120*60000),90);
assert.equal(sleepMinutes([{value:'AWAKE',startDate:date(0),endDate:date(60)}],a,a+120*60000),null);
assert.equal(latest([{value:.05,endDate:date(10)},{value:.06,endDate:date(20)}],1000).value,60);console.log('Sono sem duplicação e conversão VFC: OK');
