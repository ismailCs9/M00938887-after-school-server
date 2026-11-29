// ============================================================
// After School Classes - Back-End Server
// ============================================================

// 1. LOAD THE TOOLS we installed with npm
var express = require("express"); // Express: makes building a server easier
var cors = require("cors");       // CORS: lets our front-end (a different website) talk to this server
var path = require("path");       // path: built into Node, builds folder paths that work on any computer

// Read our secret database details from config.env (this file is NOT uploaded to GitHub)
require("dotenv").config({ path: "./config.env" });
const { MongoClient, ObjectId } = require("mongodb"); // the official MongoDB driver (no Mongoose)

// 2. CONNECT TO MONGODB ATLAS
// The connection string is built from the parts stored in config.env
const uri = process.env.MONGODB_PREFIX + process.env.MONGODB_USERNAME + ":" +
            encodeURIComponent(process.env.MONGODB_PASSWORD) + process.env.MONGODB_URL;
const client = new MongoClient(uri);
const db = client.db(process.env.DB_NAME || "afterschool"); // our database

// 3. CREATE THE SERVER APP
var app = express();

// 4. MIDDLEWARE (runs on EVERY request, in this order)

// Allow requests from other websites, e.g. our GitHub Pages front-end
app.use(cors());

// Read JSON sent in the body of POST/PUT requests (it ends up in request.body)
app.use(express.json());

// LOGGER: prints every request in the console, then passes it on
app.use(function(request, response, next) {
    console.log(new Date().toLocaleTimeString() + " - " + request.method + " request to: " + request.url);
    next(); // "carry on" to the next middleware or route
});

// STATIC FILES: a request to /images/maths.jpg sends back images/maths.jpg
var imagesPath = path.resolve(__dirname, "images");
app.use("/images", express.static(imagesPath));

// If the image was NOT found above, express.static passes the request on to here
app.use("/images", function(request, response) {
    response.status(404).send("Sorry, the image " + request.url + " does not exist.");
});

// 5. ROUTES (each one answers a specific address)

// GET / : a simple message so we know the server is running
app.get("/", function(request, response) {
    response.send("After School Classes server is running. Try /lessons");
});

// GET /lessons : sends back all the lessons from the database as JSON
app.get("/lessons", async function(request, response) {
    try {
        const lessons = await db.collection("lessons").find({}).toArray(); // {} = no filter, get all
        response.json(lessons);
    } catch (error) {
        response.status(500).json({ error: error.message });
    }
});

// POST /orders : saves a new order (sent by the front-end) into the "orders" collection
app.post("/orders", async function(request, response) {
    try {
        const order = request.body; // e.g. { name, phone, lessons: [{ lessonID, spaces }], totalSpaces }
        console.log("New order received:", JSON.stringify(order));
        const result = await db.collection("orders").insertOne(order);
        response.json(result); // { acknowledged: true, insertedId: "..." }
    } catch (error) {
        response.status(500).json({ error: error.message });
    }
});

// PUT /lessons/:id : updates ANY attribute of one lesson, e.g. { "spaces": 3 }
app.put("/lessons/:id", async function(request, response) {
    try {
        if (!ObjectId.isValid(request.params.id)) {
            return response.status(400).json({ error: "That is not a valid lesson id" });
        }
        const query = { _id: new ObjectId(request.params.id) }; // which lesson
        const updates = { $set: request.body };                   // what to change, to exactly these values
        const result = await db.collection("lessons").updateOne(query, updates);
        console.log("Lesson updated:", request.params.id, JSON.stringify(request.body));
        response.json(result); // { acknowledged: true, matchedCount: 1, modifiedCount: 1 }
    } catch (error) {
        response.status(500).json({ error: error.message });
    }
});

// GET /orders : sends back all orders (useful for checking and exporting)
app.get("/orders", async function(request, response) {
    try {
        const orders = await db.collection("orders").find({}).toArray();
        response.json(orders);
    } catch (error) {
        response.status(500).json({ error: error.message });
    }
});

// CHALLENGE - SEARCH
// GET /search?q=hen : returns lessons where subject, location, price OR spaces contains the text
app.get("/search", async function(request, response) {
    try {
        const searchText = (request.query.q || "").toLowerCase(); // the text after ?q=
        const lessons = await db.collection("lessons").find({}).toArray();
        const results = lessons.filter(function(lesson) {
            return String(lesson.subject).toLowerCase().includes(searchText) ||
                   String(lesson.location).toLowerCase().includes(searchText) ||
                   String(lesson.price).includes(searchText) ||
                   String(lesson.spaces).includes(searchText);
        });
        response.json(results);
    } catch (error) {
        response.status(500).json({ error: error.message });
    }
});

// CHALLENGE - ENROLMENT
// GET /enrolment/:lessonid : how many spaces of this lesson have been bought in ALL orders
app.get("/enrolment/:lessonid", async function(request, response) {
    try {
        const lessonID = request.params.lessonid;
        // only fetch orders that contain this lesson
        const orders = await db.collection("orders").find({ "lessons.lessonID": lessonID }).toArray();
        let enrolment = 0;
        for (const order of orders) {
            for (const item of order.lessons) {
                if (item.lessonID === lessonID) {
                    enrolment = enrolment + item.spaces; // add up the spaces bought
                }
            }
        }
        response.json({ lessonID: lessonID, enrolment: enrolment });
    } catch (error) {
        response.status(500).json({ error: error.message });
    }
});

// CHALLENGE - TEACHERS
// GET /teachers : all teachers (first name, last name, and the ids of the lessons they teach)
app.get("/teachers", async function(request, response) {
    try {
        const teachers = await db.collection("teachers").find({}).toArray();
        response.json(teachers);
    } catch (error) {
        response.status(500).json({ error: error.message });
    }
});

// GET /teachers/:id/lessons : all the lessons taught by one teacher
app.get("/teachers/:id/lessons", async function(request, response) {
    try {
        if (!ObjectId.isValid(request.params.id)) {
            return response.status(400).json({ error: "That is not a valid teacher id" });
        }
        const teacher = await db.collection("teachers").findOne({ _id: new ObjectId(request.params.id) });
        if (!teacher) {
            return response.status(404).json({ error: "Teacher not found" });
        }
        // turn the teacher's list of lesson ids into ObjectIds, then find those lessons ($in = "is in this list")
        const lessonIds = teacher.lessonIDs.map(id => new ObjectId(id));
        const lessons = await db.collection("lessons").find({ _id: { $in: lessonIds } }).toArray();
        response.json(lessons);
    } catch (error) {
        response.status(500).json({ error: error.message });
    }
});

// 6. ANYTHING ELSE: reply with a 404 "not found" error
app.use(function(request, response) {
    response.status(404).send("Sorry, that page does not exist.");
});

// 7. START THE SERVER
// render.com chooses the port itself (process.env.PORT); on our own computer we use 3000
const port = process.env.PORT || 3000;
app.listen(port, function(error) {
    if (error) {
        // e.g. another server is already using this port
        console.log("Could not start the server: " + error.message);
        return;
    }
    console.log("App started on port " + port);
});
