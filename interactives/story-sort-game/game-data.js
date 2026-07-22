/*
  ================================================================
  GAME DATA — edit this file to update all game content
  ================================================================

  This file is loaded as a plain <script> tag — no server or
  fetch() required. It works from file://, in a zip package,
  inside an iframe, and in SCORM/LMS environments.

  CONTENT FIELDS (title, description, explanation, meta fields)
  support inline HTML, e.g.:
    "description": "Use <strong>if–then</strong> form."

  matchLabel must be plain text — it is used for answer comparison.

  FIELDS PER ITEM
  ───────────────
  id          string   unique key, e.g. "item-1"
  order       number   display order; 1 = first card
  title       string   card heading (optional)
  image       string   relative path to image file
  fill        boolean  true = cover (default); false = letterbox/contain
  description string   body text on the card (HTML supported)
  matchLabel  string   the correct word-bank answer (plain text only)
  explanation string   revealed after a correct match (HTML supported)
  ================================================================
*/

window.GAME_DATA = {
  "meta": {
    "title": "The AirBnB Analogy",
    "subtitle": "ID Token vs. Access Token: What are they and why does it matter?",
    "description": "In this activity, you'll use the analogy of renting an AirBnB to explore the key differences between ID Tokens and Access Tokens — two concepts at the heart of modern authentication.",
    "instructions": "Each card contains a step in the sequence. Drag-and-drop the words from the Word Bank to its correct card."
  },
  "items": [
    {
      "id": "item-1",
      "order": 1,
      "title": "Booking Submission",
      "image": "images/booking.png",
      "description": "",
      "matchLabel": "Token Request",
      "explanation": "The booking submission is the token request (you provide your ID, credit card, account details)."
    },
    {
      "id": "item-2",
      "order": 2,
      "title": "The Host",
      "image": "images/host.png",
      "description": "",
      "matchLabel": "Authorization Server",
      "explanation": "The Host is the Authorization Server: The host verifies the guest's identity (payment, ID) and issues the code."
    },
    {
      "id": "item-3",
      "order": 3,
      "title": "Reservation Confirmation",
      "image": "images/confirmation.png",
      "fill": false,
      "description": "",
      "matchLabel": "ID Token",
      "explanation": "The ID Token is the guest's booking confirmation or itinerary."
    },
    {
      "id": "item-4",
      "order": 4,
      "title": "The Key Code",
      "image": "images/key-code.png",
      "description": "",
      "matchLabel": "Access Token",
      "explanation": "The Key Code is the Access Token: The guest uses the code to unlock the door, just like an app uses a token to unlock an API."
    },
    {
      "id": "item-5",
      "order": 5,
      "title": "The Property",
      "image": "images/property.png",
      "description": "",
      "matchLabel": "Resource Server",
      "explanation": "The Property is the Resource Server: The smart lock checks if the code is valid before opening the door, just like an API validates a token before sharing data."
    },
    {
      "id": "item-6",
      "order": 6,
      "title": "Access Limits",
      "image": "images/scopes.png",
      "fill": false,
      "description": "",
      "matchLabel": "Scopes (Permissions)",
      "explanation": "It Has Scopes (Permissions): The code might open the front door and the gym, but it won't open the host's private supply closet."
    },
    {
      "id": "item-7",
      "order": 7,
      "title": "Booking Dates",
      "image": "images/time-limited.png",
      "fill": false,
      "description": "",
      "matchLabel": "Time-limited",
      "explanation": "It is Time-Limited: The code only works during the booked stay. Once checkout time hits, the code expires."
    }
  ]
};
