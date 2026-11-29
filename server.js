// ============================================================
// After School Classes - Back-End Server
// ============================================================

// 1. LOAD THE TOOLS we installed with npm
var express = require("express"); // Express: makes building a server easier
var cors = require("cors");       // CORS: lets our front-end (a different website) talk to this server
var path = require("path");       // path: built into Node, builds folder paths that work on any computer

// 2. CREATE THE SERVER APP
var app = express();

// 3. MIDDLEWARE (runs on EVERY request, in this order)

// Allow requests from other websites, e.g. our GitHub Pages front-end
app.use(cors());

// Read JSON sent in the body of POST/PUT requests (it ends up in request.body)
app.use(express.json());

// LOGGER: prints every request in the terminal, then passes it on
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

// 4. THE LESSONS DATA
// (later in the module this will come from the MongoDB database instead)
var lessons = [
    { id: 1001, subject: "Maths",    location: "Hendon",        price: 100, spaces: 5, image: "maths.jpg" },
    { id: 1002, subject: "English",  location: "Colindale",     price: 90,  spaces: 5, image: "english.jpg" },
    { id: 1003, subject: "Science",  location: "Brent Cross",   price: 95,  spaces: 5, image: "science.jpg" },
    { id: 1004, subject: "Art",      location: "Golders Green", price: 80,  spaces: 5, image: "art.jpg" },
    { id: 1005, subject: "Music",    location: "Hendon",        price: 85,  spaces: 5, image: "music.jpg" },
    { id: 1006, subject: "Football", location: "Colindale",     price: 70,  spaces: 5, image: "football.jpg" },
    { id: 1007, subject: "Coding",   location: "Hendon",        price: 120, spaces: 5, image: "coding.jpg" },
    { id: 1008, subject: "Drama",    location: "Brent Cross",   price: 75,  spaces: 5, image: "drama.jpg" },
    { id: 1009, subject: "Chess",    location: "Golders Green", price: 60,  spaces: 5, image: "chess.jpg" },
    { id: 1010, subject: "Swimming", location: "Mill Hill",     price: 110, spaces: 5, image: "swimming.jpg" }
];

// 5. ROUTES (each one answers a specific address)

// GET / : a simple message so we know the server is running
app.get("/", function(request, response) {
    response.send("After School Classes server is running. Try /lessons");
});

// GET /lessons : sends back all the lessons as JSON
app.get("/lessons", function(request, response) {
    response.json(lessons);
});

// POST /orders : receives a new order from the front-end
app.post("/orders", function(request, response) {
    var order = request.body; // the JSON the front-end sent
    console.log("New order received:", order);
    response.json({ message: "Order received" });
});

// 6. ANYTHING ELSE: reply with a 404 "not found" error
app.use(function(request, response) {
    response.status(404).send("Sorry, that page does not exist.");
});

// 7. START THE SERVER on port 3000
app.listen(3000, function() {
    console.log("App started on port 3000");
});
