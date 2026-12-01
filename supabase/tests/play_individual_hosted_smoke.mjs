// Ejecutar con Node 26 desde la raíz del repo, exclusivamente contra aurevia-dev. Crea datos sintéticos de ensayo.
import { createClient } from '@supabase/supabase-js';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as zlib from 'node:zlib';
const url='https://qyjiqluwzhkyiwvfwepe.supabase.co', key=readFileSync('.env.aurevia-dev.local', 'utf8').match(/^VITE_AUREVIA_DEV_PUBLIC_KEY=(.+)$/m)?.[1].trim();
assert(key, 'Falta la clave pública de aurevia-dev.');
const client=()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const unwrap=({data,error},tag)=>{if(error) throw Error(tag+': '+(error.code||error.status||error.message));return data};
const rpc=async(c,n,args)=>unwrap(await c.rpc(n,args),n);
const deny=async(c,n,args)=>assert((await c.rpc(n,args)).error,n+' accepted invalid request');
function image(i, label) {
 const salt=createHash('sha256').update(label+i).digest();
 const int=n=>{const a=Buffer.alloc(4);a.writeUInt32BE(n>>>0);return a};
 const chunk=(type,body)=>{const payload=Buffer.concat([Buffer.from(type),body]);return Buffer.concat([int(body.length),payload,int(zlib.crc32(payload))])};
 const rows=Buffer.alloc(64*193);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const p=y*193+1+x*3; rows[p]=(x*3+i)%256; rows[p+1]=(y*3+i)%256; rows[p+2]=salt[(x+y)%salt.length];
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
   chunk('IHDR',Buffer.concat([int(64),int(64),Buffer.from([8,2,0,0,0])])),
   chunk('IDAT',zlib.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);
}
const slug='play-ensayo';
async function start(label){
 const c=client(); const auth=unwrap(await c.auth.signInAnonymously(),'anonymous');
 assert(auth.user.is_anonymous);
 const [event]=await rpc(c,'validate_and_grant_guest_access',{p_slug:slug,p_pin:null});
 const args={p_event_id:event.event_id};
 assert.equal((await rpc(c,'play_individual_progress',args)).status,'join');
 await deny(c,'play_individual_save_answer',{...args,p_game:1,p_question:1,p_choice:1});
 await rpc(c,'play_individual_join',{...args,p_name:label});
 return {c,args,auth};
}
async function quiz({c,args},game,choices){
 let state;
 for(const [i,choice] of choices.entries()) state=await rpc(c,'play_individual_save_answer',{...args,p_game:game,p_question:i+1,p_choice:choice});
 return state;
}
async function photo({c},label,i){
 const bytes=image(i,label);
 const up=await rpc(c,'initiate_media_upload',{p_slug:slug,p_mime_type:'image/png',p_expected_bytes:bytes.length,
  p_file_sha256:createHash('sha256').update(bytes).digest('hex'),p_participant_name:label,
  p_consent_accepted:true,p_table_id:null,p_invitation_group_id:null});
 for(const path of [up.original_path,up.thumb_path]) unwrap(await c.storage.from('aurevia-memories').upload(path,bytes,{contentType:'image/png'}),'upload '+path.split('/').at(-1));
 const complete=await rpc(c,'complete_media_upload',{p_upload_id:up.upload_id,p_width:64,p_height:64,p_thumb_width:64,p_thumb_height:64,p_caption:'Ensayo automatizado',p_is_minor_protected:false});
 return complete.media_id;
}
(async()=>{
 const stamp=randomUUID().slice(0,8), which=Math.floor(Math.random()*40)*6;
 const a=await start('Ensayo A '+stamp), b=await start('Ensayo B '+stamp);
 const before=await rpc(a.c,'play_individual_progress',a.args);
 assert.equal(before.questions[0].options[0],'Medell\u00edn');
 assert(before.questions[0].prompt.startsWith('\u00bf'));
 assert(before.questions.every(q=>!('correct' in q)));
 await deny(a.c,'play_individual_save_moment',{...a.args,p_slot:1,p_media_id:randomUUID()});
 await deny(a.c,'play_individual_solve',{...a.args,p_words:[]});
 await deny(a.c,'set_play_individual_phrase',{p_slug:slug,p_phrase:'Intento sin permiso'});
 const choices=[1,2,3,4,1,2,3,4,1,2], dilemma=[1,2,1,2,1];
 assert.equal((await quiz(a,1,choices)).game,2);
 assert.equal((await quiz(a,2,dilemma)).game,3);
 assert.equal((await rpc(b.c,'play_individual_progress',b.args)).game,1);
 const fresh=client();
 unwrap(await fresh.auth.setSession({access_token:a.auth.session.access_token,refresh_token:a.auth.session.refresh_token}),'resume');
 assert.equal((await rpc(fresh,'play_individual_progress',a.args)).answers.length,15);
 await quiz(b,1,choices);await quiz(b,2,dilemma);
 const foreign=await photo(b,'Ensayo B '+stamp,which+5);
 const save=(slot,id)=>rpc(a.c,'play_individual_save_moment',{...a.args,p_slot:slot,p_media_id:id});
 await deny(a.c,'play_individual_save_moment',{...a.args,p_slot:1,p_media_id:foreign});
 const first=await photo(a,'Ensayo A '+stamp,which+1);
 assert.equal((await save(1,first)).photos.length,1);
 assert.equal((await save(1,first)).photos.length,1);
 await deny(a.c,'play_individual_save_moment',{...a.args,p_slot:2,p_media_id:first});
 let state;
 for(let i=2;i<=4;i++)state=await save(i,await photo(a,'Ensayo A '+stamp,which+i));
 assert.equal(state.game,4);assert.equal(state.photos.length,4);assert.equal(state.revealed,null);
 for(const {path} of state.photos){
  const {signedUrl}=unwrap(await a.c.storage.from('aurevia-memories').createSignedUrl(path,60),'signed owner image');
  assert((await fetch(signedUrl)).ok);
  assert((await b.c.storage.from('aurevia-memories').createSignedUrl(path,60)).error);
 }
 await deny(a.c,'play_individual_solve',{...a.args,p_words:[]});
 const expected='Gracias por hacer de esta noche un recuerdo inolvidable';
 const ids=expected.split(' ').map(text=>state.words.find(w=>w.text===text).id);
 state=await rpc(a.c,'play_individual_solve',{...a.args,p_words:ids});
 assert.equal(state.game,5);assert.equal(state.revealed,expected);
 assert.equal((await rpc(fresh,'play_individual_progress',a.args)).game,5);
 assert.equal((await rpc(b.c,'play_individual_progress',b.args)).photos.length,0);
 await deny(a.c,'play_individual_score',{...a.args,p_user_id:a.auth.user.id});
 console.log('Cuatro juegos, 5 cargas reales, fotos firmadas, recuperación, aislamiento e idempotencia aprobados. Ensayo '+stamp);
})().catch(e=>{console.error(e.message);process.exitCode=1});
