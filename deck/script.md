# Jetmori: what to say

7 to 8 minutes. One block a slide, so turn the page at each number. In a hurry, read only the first sentence of slides 16 to 25.

**1 · Jetmori**
Hi everyone. This is Jetmori, the best flight organizer you will ever put on your phone.

**2 · Jetmori, in black**
It also comes in black, with a real 3D earth. And this is not a video. The earth is live, so I can turn it right now.

**3 · Stack**
Let me start with the tech. The whole app is plain HTML, CSS and JavaScript. No framework. Capacitor puts it inside an iPhone app. Then we wrote four Swift plugins, for the things only a phone can do: reading documents, proving the app is real, Apple Maps, and the app icon.

**4 · Tickets**
Every flight you have is here: past, next and later. Today we fly from Philadelphia to San Francisco.

**5 · Reading**
So how does a ticket get in? You just take a photo. Apple's Vision finds the text and the barcode. For a PDF, we use PDFKit. Everything marked in blue is what it really found on this sample ticket. All of this happens on the phone. Nothing is uploaded.

**6 · Parsing**
But text is not a flight yet. We still have to understand it. There are three readers. The barcode goes first, because it is made for machines. Then come our own rules, for things the barcode doesn't have, like the departure time. If something is still missing, Apple's on-device model helps. But AI can make things up, so we only keep its answer if it is really printed on the ticket.

**7 · Checking**
Next, we check the flight with two sources, AeroDataBox and adsbdb. Here I typed the wrong time. The app sees it, offers the right one, and I just tap. Empty fields are filled in, but it never changes what you wrote by itself.

**8 · Server**
That data needs an API key, and a key inside an app can be stolen. So the key stays on our own server, a small Node service on a Windows PC. The phone uses Apple's App Attest to prove that it is the real app. The server also remembers recent answers, waits 1.1 seconds between calls, and stops at 20 a day. So we never burn the budget.

**9 · On time**
Now it is travel day. One tap, and the phone knows when to leave. It takes the departure time, then subtracts the drive and two hours at the airport. Here it says 14:56, and it will remind me.

**10 · Go**
Go shows me the way. OSRM plans the drive, Transitous plans the train, and MapLibre draws the map. The big map on the right is our own analysis. We took all 408 census tracts in Philadelphia, and calculated the drive to the airport from each one. The white part is under 30 minutes. That is 58 percent of the people in the city.

**11 · Airport**
At the airport, it tells me where to eat and where to shop. The places come from OpenStreetMap, the photos from Wikimedia, and the weather from Open-Meteo.

**12 · Aircraft**
This is my favorite part. Jetmori draws the plane you will fly on. From the registration we get the type, and from the type we get the outline. Then we paint it in the airline's colors. There are 42 types and 67 liveries, and everything is vector, so it is always sharp.

**13 · Journey**
Then you can watch the whole flight. It looks 3D, but there is no 3D library. We calculate every dot in JavaScript.

**14 · Night**
This is the same flight, over the real earth. One shader mixes three NASA pictures: day, night and clouds. And the sun is where it will really be at that minute.

**15 · Globe**
Let me show you how the globe works. Most maps ask: where does this place go on the screen? We ask the opposite. For every dot on the screen, we ask: which place is under it? If it is land, the dot gets big. If it is sea, it stays small. This is called inverse projection, and it is fast enough to run while the globe turns.

**16 · Atlas**
After the trip, every flight goes into the Atlas. These are sample flights. There are ten pages, and we drew all of them ourselves, without a chart library.

**17 · Crossed**
First, the countries you flew over. We put each great circle on a half-degree grid of the world, and count the kilometers over each country. Fisher-Jenks then finds the natural breaks for the five colors.

**18 · Network**
This is every airline route in OpenFlights, more than 67 thousand of them, drawn with datashader in Python. The orange ones are yours.

**19 · Routes**
The more you fly a route, the thicker it gets.

**20 · Airports**
Every take-off and every landing builds a tower. JFK wins.

**21 · Airlines**
These are the airlines you fly with. Every tail here is drawn with code.

**22 · Distance**
The longest flight is New York to Hong Kong. On a flat map, this route looks strange. On a globe, you can see why it goes over the top.

**23 · Types**
These are all your planes, at the same scale.

**24 · Hours**
Here the sun goes around the earth, and each flight lights up at its own hour.

**25 · Years**
And this is every flight, year by year. Any page can be shared as a picture.

**26 · Private**
All your tickets stay on your phone. No account, no analytics, no ads.

**27 · Thanks**
So that is Jetmori. It reads your ticket, takes you to the airport, and remembers every mile. The best flight organizer, built on open data. Thank you!
