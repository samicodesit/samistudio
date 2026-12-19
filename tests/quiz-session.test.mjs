import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createQuiz} from '../lib/quiz-session.mjs'
import quiz from '../1000-lives/engine.js'

test('one invite, isolated submissions, simultaneous updates, shared time and deletion',async()=>{
  class Conflict extends Error {}
  const rows=new Map()
  let version=0, time=Date.now()
  const store={
    BlobPreconditionFailedError:Conflict,
    async get(path,opts){
      assert.equal(opts.useCache,false)
      const current=rows.get(path)
      return current && {stream:current.bytes,blob:{etag:current.etag,url:path}}
    },
    async put(path,bytes,opts){
      assert.equal(opts.access,'private')
      assert.equal(opts.ttlDays,2)
      assert.equal(bytes.includes('want0'),false)
      if(rows.get(path)?.etag!==opts.ifMatch)throw new Conflict()
      rows.set(path,{etag:String(++version),bytes})
    },
    async del(path,opts){
      if(rows.get(path)?.etag!==opts.ifMatch)throw new Conflict()
      rows.delete(path)
    }
  }
  const origin='https://samistudio.nl',handle=createQuiz(store,origin,()=>time)
  let id
  async function post(action,cookie='',data={},expected=200){
    const response=await handle(new Request(origin+'/api/pair-quiz',{
      method:'POST',headers:{origin,cookie,'content-type':'application/json'},
      body:JSON.stringify({id,action,...data})
    }))
    assert.equal(response.status,expected)
    return {...await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]}
  }
  const a=await post('new')
  id=a.id
  const b=await post('join','',{code:a.invite})
  await post('join','',{code:a.invite},403)
  await post('status','',{},403)
  const answers=Object.fromEntries(quiz.prompts(false).map(q=>[q.id,q.type==='two'?[1,0]:[0]]))
  await post('submit',a.cookie,{answers},400)
  const payload={answers,consent:true}
  const both=await Promise.all([post('submit',a.cookie,payload),post('submit',b.cookie,payload)])
  assert.equal(both.filter(r=>r.answers).length,1)
  assert.deepEqual((await post('status',a.cookie)).answers,[answers,answers])
  assert.equal((await post('request',a.cookie)).until,null)
  assert.equal((await post('request',b.cookie)).until,time+43200000)
  await post('delete',a.cookie)
  await post('status',b.cookie,{},410)
  assert.equal(rows.size,0)
  const pending=await post('new')
  id=pending.id
  time+=48*3600000
  await post('status',pending.cookie,{},410)
})
