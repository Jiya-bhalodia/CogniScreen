-- In the Supabase SQL editor, replace each UUID/email and execute each section separately.
-- User A session (read and write their own records):
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"701d6d0a-cfef-4d67-86be-918ee40470ae","role":"authenticated","email":"alex@gmail.com"}',true);
select id,user_id from public.activity_results;
select id,user_id from public.observations;
select id,user_id from public.tasks;
select id,user_id from public.handovers;
select id,user_id from public.contacts;
select user_id,kind from public.care_documents;
rollback;

-- Invitation account-linking verification (create the pending invite in the app first).
-- Replace INVITATION_TOKEN, USER_A_UUID, USER_B_UUID, USER_C_UUID, and the emails below.
-- User B is the invited email; User C is an unrelated account. Run each transaction
-- separately so the request.jwt.claims identity is explicit.

-- As User B, get_invitation must return the invitation, but direct SELECT must not
-- reveal a pending row before the response. Then accept it once.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"USER_B_UUID","role":"authenticated","email":"INVITED_EMAIL"}',true);
select * from public.get_invitation('INVITATION_TOKEN');
select id,status from public.connections where token='INVITATION_TOKEN'; -- zero rows while pending
select public.accept_invitation('INVITATION_TOKEN',true);
select id,status,accepted_by,responded_by from public.connections where token='INVITATION_TOKEN'; -- accepted_by is User B
rollback;

-- As unrelated User C, neither RPC may reveal nor accept User B's invitation.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"USER_C_UUID","role":"authenticated","email":"UNRELATED_EMAIL"}',true);
select * from public.get_invitation('INVITATION_TOKEN'); -- zero rows
select public.accept_invitation('INVITATION_TOKEN',true); -- must raise not found/no longer pending
rollback;

-- Repeat as User B on a separate pending invite with p_accept=false. Status must
-- become declined, accepted_by must stay null, and a second response must fail.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"USER_B_UUID","role":"authenticated","email":"INVITED_EMAIL"}',true);
select public.accept_invitation('DECLINE_TEST_TOKEN',false);
select id,status,accepted_by,responded_by from public.connections where token='DECLINE_TEST_TOKEN';
rollback;

-- User B session: rows above owned by A must be absent. The update/delete below must affect zero rows.
begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"2fb317a5-4474-4291-9506-c5e919ead201","role":"authenticated","email":"ava@gmail.com"}',true);
select id,user_id from public.activity_results;
select id,user_id from public.observations;
select id,user_id from public.tasks;
update public.tasks set title='unauthorized test' where id='USER_A_TASK_UUID';
delete from public.activity_results where id='USER_A_RESULT_UUID';
-- An insert assigning A as owner must be rejected by WITH CHECK.
-- insert into public.tasks(user_id,title) values ('USER_A_UUID','RLS test');
rollback;
