-- ============================================================================
--  CivicPulse — OPTIONAL demonstration data
--
--  Run this AFTER you have created at least one account in the app, because
--  every seeded report is attached to the first registered profile.
--
--  All seeded complaints are stored with is_demo = true and are labelled
--  "Demo data" in the interface. They are NOT real municipal complaints.
-- ============================================================================

do $$
declare
  v_user uuid;
  v_count integer;
  v_departments integer;
begin
  select id into v_user
    from public.profiles
   order by created_at
   limit 1;

  if v_user is null then
    raise notice 'No profile found. Sign up in the app first, then run seed.sql again.';
    return;
  end if;

  select count(*) into v_count from public.issues where is_demo;
  if v_count > 0 then
    raise notice 'Demonstration reports already exist (% found). Seed script skipped.', v_count;
    return;
  end if;

  -- ---------------------------------------------------------------- departments
  insert into public.departments (name, description) values
    ('Roads & Public Works',   'Potholes, footpaths, road resurfacing and street furniture.'),
    ('Sanitation',             'Waste collection, public toilets and street cleaning.'),
    ('Water Supply',           'Drinking water supply, pipelines and metering.'),
    ('Electrical Services',    'Streetlighting and electrical infrastructure in public spaces.'),
    ('Drainage & Sewerage',    'Storm drains, sewer lines and flooding complaints.'),
    ('Traffic & Transport',    'Traffic signals, signage, junctions and public transport.'),
    ('Parks & Recreation',     'Parks, playgrounds, gardens and community facilities.'),
    ('Public Health',          'Hygiene hazards, vector control and public health risks.')
  on conflict (name) do nothing;

  -- -------------------------------------------------------------------- issues
  insert into public.issues
    (title, description, category, location, latitude, longitude, status,
     reported_by, assigned_department, resolved_at, is_demo, created_at, updated_at)
  values
    (
      'Deep pothole at Sector 12 market entrance',
      'A pothole roughly two feet wide has opened at the main market entrance. Two-wheelers swerve into the oncoming lane to avoid it and it fills with water after rain, so it is invisible at night. It has damaged at least one scooter we know of.',
      'roads', 'Sector 12 market entrance, Ward 4', 28.613939, 77.209021,
      'in_progress', v_user,
      (select id from public.departments where name = 'Roads & Public Works'),
      null, true, now() - interval '18 days', now() - interval '3 days'
    ),
    (
      'Overflowing waste bins near Green Park metro',
      'The two municipal bins outside the metro exit have not been emptied for over a week. Waste is spreading onto the footpath and stray animals are tearing the bags open. The smell reaches the nearby clinic waiting area.',
      'garbage', 'Green Park metro station, Gate 2', 28.558800, 77.200600,
      'resolved', v_user,
      (select id from public.departments where name = 'Sanitation'),
      now() - interval '21 days', true, now() - interval '30 days', now() - interval '21 days'
    ),
    (
      'No water supply in Block C for three days',
      'Residents of Block C have had no piped water since Monday morning. The tanker arrives once a day but is not enough for 40 flats. The pump room was locked on Tuesday so nobody could check the pressure valve.',
      'water', 'Block C, Sunrise Apartments, Ward 7', 28.620100, 77.218900,
      'verified', v_user,
      (select id from public.departments where name = 'Water Supply'),
      null, true, now() - interval '5 days', now() - interval '2 days'
    ),
    (
      'Streetlights not working on Lake Road stretch',
      'Six streetlights between the boat club and the bus stop have been dark for two weeks. The stretch is used by morning walkers and school children and the footpath has an open drain edge, so it is genuinely unsafe after sunset.',
      'streetlights', 'Lake Road, between boat club and bus stop', 28.604400, 77.199200,
      'assigned', v_user,
      (select id from public.departments where name = 'Electrical Services'),
      null, true, now() - interval '8 days', now() - interval '4 days'
    ),
    (
      'Blocked storm drain flooding Market Street',
      'The storm drain outside shop number 14 is completely blocked with silt and plastic. Any rain floods the footpath and enters two shops. We cleared the surface debris ourselves but the line itself needs jetting.',
      'drainage', 'Market Street, near shop 14, Ward 3', 28.631200, 77.225500,
      'under_review', v_user,
      null, null, true, now() - interval '2 days', now() - interval '1 day'
    ),
    (
      'Public toilet near bus depot needs urgent cleaning',
      'The public toilet next to the bus depot has not been cleaned for days and the water connection is broken. It is the only facility for the vendors and passengers on that side of the road.',
      'sanitation', 'Bus depot, Platform 1 side, Ward 2', 28.642300, 77.186400,
      'reported', v_user, null, null, true, now() - interval '1 day', now() - interval '1 day'
    ),
    (
      'Traffic signal at Ring Road junction is dead',
      'The signal at the Ring Road / School Lane junction has been off since the storm. Cars, autos and school buses are negotiating the crossing on judgement alone during peak hours. A temporary stop board would help until it is repaired.',
      'traffic', 'Ring Road / School Lane junction', 28.617800, 77.231100,
      'in_progress', v_user,
      (select id from public.departments where name = 'Traffic & Transport'),
      null, true, now() - interval '12 days', now() - interval '2 days'
    ),
    (
      'Broken swings in Ward 7 children''s park',
      'Two of the four swings in the children''s park have broken chains and the see-saw handle is missing. Children still use the equipment, which is risky. The park caretaker has roped off one swing but not the see-saw.',
      'parks', 'Ward 7 children''s park, near community hall', 28.598700, 77.210300,
      'resolved', v_user,
      (select id from public.departments where name = 'Parks & Recreation'),
      now() - interval '25 days', true, now() - interval '40 days', now() - interval '25 days'
    ),
    (
      'Broken footpath tiles outside City Hospital',
      'Loose and broken paver blocks outside the hospital main gate cause people to trip, especially elderly patients. Two tiles are missing entirely, leaving a 10 cm deep gap.',
      'roads', 'City Hospital main gate, Ward 5', 28.625500, 77.204800,
      'reported', v_user, null, null, true, now() - interval '3 days', now() - interval '3 days'
    );

  -- --------------------------------------------------------- status history
  with steps (seq, previous_status, new_status, remarks) as (
    values
      (1, null,             'reported',     'Report received and added to the municipal queue.'),
      (2, 'reported',       'under_review', 'Complaint reviewed by the control room.'),
      (3, 'under_review',   'verified',     'Field officer confirmed the problem at the reported location.'),
      (4, 'verified',       'assigned',     'Work order issued to the responsible department.'),
      (5, 'assigned',       'in_progress',  'Department crew has started the repair work.'),
      (6, 'in_progress',    'resolved',     'Work completed and verified by the department supervisor.')
  )
  insert into public.status_history
    (issue_id, previous_status, new_status, updated_by, updated_by_name, remarks, created_at)
  select
    i.id,
    s.previous_status,
    s.new_status,
    null,
    'Municipal officer (demo)',
    s.remarks,
    i.created_at + (s.seq || ' days')::interval
  from public.issues i
  join steps s on s.seq <= case i.status
      when 'reported' then 1
      when 'under_review' then 2
      when 'verified' then 3
      when 'assigned' then 4
      when 'in_progress' then 5
      when 'resolved' then 6
      else 1
    end
  where i.is_demo;

  -- ------------------------------------------------------------- notifications
  insert into public.notifications (user_id, issue_id, message, created_at)
  select
    i.reported_by,
    i.id,
    format('Report %s is now "%s".', i.reference_number,
           initcap(replace(i.status, '_', ' '))),
    i.updated_at
  from public.issues i
  where i.is_demo
    and i.status <> 'reported';

  -- ------------------------------------------------------------------ comments
  insert into public.comments (issue_id, user_id, content, created_at)
  select
    i.id,
    i.reported_by,
    'Confirming this is still unresolved as of today. Happy to show the crew the exact spot if it helps.',
    i.created_at + interval '1 day'
  from public.issues i
  where i.is_demo
    and i.category in ('roads', 'water', 'drainage');

  -- --------------------------------------------------------------------- votes
  insert into public.votes (issue_id, user_id, created_at)
  select i.id, i.reported_by, i.created_at + interval '2 hours'
  from public.issues i
  where i.is_demo
    and i.category in ('roads', 'garbage', 'streetlights')
  on conflict (issue_id, user_id) do nothing;

  select count(*) into v_departments from public.departments;

  raise notice 'CivicPulse demonstration data seeded: % departments and 9 demo reports.',
    v_departments;
end;
$$;
