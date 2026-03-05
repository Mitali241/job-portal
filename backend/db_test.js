import dns from 'dns';
dns.setServers(['8.8.8.8']);
dns.setDefaultResultOrder('ipv4first');

import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const uri = process.env.MONGO_URI;
console.log('Connecting to:', uri.replace(/:.+?@/, ':****@'));

async function test() {
    try {
        console.log('Starting connection...');
        await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 5000,
            family: 4,
        });
        console.log('Connected successfully!');
        process.exit(0);
    } catch (err) {
        console.error('Connection error:', err);
        process.exit(1);
    }
}

test();
