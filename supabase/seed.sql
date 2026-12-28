insert into campus.clubs(id,doc) values
('codeoholics',$obj${"id":"codeoholics","name":"CodeOHolics Club","group":"Technical and innovation","focus":"Competitive programming, open source, hackathons and code-a-thons","project":"","link":""}$obj$::jsonb),
('intel',$obj${"id":"intel","name":"Intel Club","group":"Technical and innovation","focus":"Hardware and software workshops and engineering clinics","project":"","link":""}$obj$::jsonb),
('idea-genesis',$obj${"id":"idea-genesis","name":"Idea Genesis Club","group":"Technical and innovation","focus":"Student ideas, startups and innovation challenges","project":"","link":""}$obj$::jsonb),
('robotics',$obj${"id":"robotics","name":"Robotics Club","group":"Technical and innovation","focus":"Robotics, automation and competitions","project":"","link":""}$obj$::jsonb),
('innovative',$obj${"id":"innovative","name":"Innovative Club","group":"Technical and innovation","focus":"Interdisciplinary projects and SAC collaborations","project":"","link":""}$obj$::jsonb),
('akriti',$obj${"id":"akriti","name":"Akriti","group":"Culture, literature and media","focus":"Dance, music, festivals and Pegasus","project":"","link":""}$obj$::jsonb),
('the-lexis',$obj${"id":"the-lexis","name":"The Lexis Club","group":"Culture, literature and media","focus":"Debates, public speaking, writing and communication","project":"","link":""}$obj$::jsonb),
('film-photography',$obj${"id":"film-photography","name":"Film & Photography Club (FAP)","group":"Culture, literature and media","focus":"Photography, filmmaking and event coverage","project":"","link":""}$obj$::jsonb),
('luminous',$obj${"id":"luminous","name":"Luminous Club","group":"Culture, literature and media","focus":"Student engagement and campus activities","project":"","link":""}$obj$::jsonb),
('sahaya',$obj${"id":"sahaya","name":"Sahaya","group":"Service, sports and campus units","focus":"Outreach, charity and welfare","project":"","link":""}$obj$::jsonb),
('nss-unit',$obj${"id":"nss-unit","name":"NSS Unit","group":"Service, sports and campus units","focus":"Community volunteering","project":"","link":""}$obj$::jsonb),
('ncc',$obj${"id":"ncc","name":"NCC","group":"Service, sports and campus units","focus":"Cadet training and service","project":"","link":""}$obj$::jsonb),
('sports',$obj${"id":"sports","name":"Sports Club","group":"Service, sports and campus units","focus":"Cricket, basketball, volleyball and indoor games","project":"","link":""}$obj$::jsonb),
('parivartana',$obj${"id":"parivartana","name":"Parivartana","group":"Service, sports and campus units","focus":"Awareness drives and festivals","project":"","link":""}$obj$::jsonb),
('acse',$obj${"id":"acse","name":"ACSE","group":"Professional and departmental","focus":"Association of Computer Science and Engineering, careers and clinics","project":"","link":""}$obj$::jsonb),
('ieee',$obj${"id":"ieee","name":"IEEE","group":"Professional and departmental","focus":"Engineering and technology","project":"","link":""}$obj$::jsonb),
('csi',$obj${"id":"csi","name":"CSI","group":"Professional and departmental","focus":"Computer Society of India","project":"","link":""}$obj$::jsonb),
('iste',$obj${"id":"iste","name":"ISTE","group":"Professional and departmental","focus":"Indian Society for Technical Education","project":"","link":""}$obj$::jsonb),
('aimers',$obj${"id":"aimers","name":"AIMERS","group":"Professional and departmental","focus":"Artificial Intelligence Medical and Engineering Researchers Society","project":"","link":""}$obj$::jsonb)
on conflict(id) do nothing;
insert into campus.venues(id,doc) values
('auditorium',$obj${"id":"auditorium","name":"Auditorium","capacity":1200}$obj$::jsonb),
('grounds',$obj${"id":"grounds","name":"Outdoor grounds","capacity":300}$obj$::jsonb),
('seminar',$obj${"id":"seminar","name":"Seminar halls","capacity":100}$obj$::jsonb)
on conflict(id) do nothing;