import dns from 'dns';
dns.setServers(['8.8.8.8']);


dns.resolveSrv('_mongodb._tcp.job-portal.m2naov1.mongodb.net', (err, addresses) => {
    if (err) {
        console.error('DNS Srv Error:', err);
    } else {
        console.log('DNS Srv Addresses:', addresses);
    }
});

dns.lookup('job-portal.m2naov1.mongodb.net', (err, address, family) => {
    if (err) {
        console.error('DNS Lookup Error:', err);
    } else {
        console.log('DNS Lookup:', address, 'Family:', family);
    }
});
