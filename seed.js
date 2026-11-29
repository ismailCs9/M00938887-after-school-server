// ============================================================
// seed.js - fills the database with the starting data
// Run it with:  node seed.js
// It RESETS the lessons, teachers and orders collections, so every lesson
// goes back to 5 spaces and all test orders are removed.
// ============================================================

require("dotenv").config({ path: "./config.env" });
const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_PREFIX + process.env.MONGODB_USERNAME + ":" +
            encodeURIComponent(process.env.MONGODB_PASSWORD) + process.env.MONGODB_URL;
const client = new MongoClient(uri);

// the 10 lessons (each starts with 5 spaces)
const lessons = [
    { subject: "Maths",    location: "Hendon",        price: 100, spaces: 5, image: "maths.jpg" },
    { subject: "English",  location: "Colindale",     price: 90,  spaces: 5, image: "english.jpg" },
    { subject: "Science",  location: "Brent Cross",   price: 95,  spaces: 5, image: "science.jpg" },
    { subject: "Art",      location: "Golders Green", price: 80,  spaces: 5, image: "art.jpg" },
    { subject: "Music",    location: "Hendon",        price: 85,  spaces: 5, image: "music.jpg" },
    { subject: "Football", location: "Colindale",     price: 70,  spaces: 5, image: "football.jpg" },
    { subject: "Coding",   location: "Hendon",        price: 120, spaces: 5, image: "coding.jpg" },
    { subject: "Drama",    location: "Brent Cross",   price: 75,  spaces: 5, image: "drama.jpg" },
    { subject: "Chess",    location: "Golders Green", price: 60,  spaces: 5, image: "chess.jpg" },
    { subject: "Swimming", location: "Mill Hill",     price: 110, spaces: 5, image: "swimming.jpg" }
];

async function seed() {
    try {
        await client.connect();
        const db = client.db(process.env.DB_NAME || "afterschool");

        // 1. empty the collections
        await db.collection("lessons").deleteMany({});
        await db.collection("teachers").deleteMany({});
        await db.collection("orders").deleteMany({});

        // 2. add the lessons; MongoDB gives each one a new _id
        const result = await db.collection("lessons").insertMany(lessons);
        const ids = result.insertedIds; // { 0: ObjectId(...), 1: ObjectId(...), ... } in the same order as the list
        const id = (index) => ids[index].toString();

        // 3. add the teachers, each linked to the ids of the lessons they teach
        await db.collection("teachers").insertMany([
            { firstName: "Mark",  lastName: "Jones",  lessonIDs: [id(0), id(6), id(8)] }, // Maths, Coding, Chess
            { firstName: "Sarah", lastName: "Khan",   lessonIDs: [id(1), id(7)] },        // English, Drama
            { firstName: "David", lastName: "Okafor", lessonIDs: [id(2), id(5), id(9)] }, // Science, Football, Swimming
            { firstName: "Emily", lastName: "Chen",   lessonIDs: [id(3), id(4)] }         // Art, Music
        ]);

        console.log("Database ready: 10 lessons, 4 teachers, 0 orders.");
    } catch (error) {
        console.log("Something went wrong:", error.message);
    } finally {
        await client.close();
    }
}

seed();
