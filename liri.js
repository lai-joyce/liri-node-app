const { TwitterApi } = require("twitter-api-v2");
const fs = require("fs");

const apiKeys = require("./keys.js");

const twitterClient = new TwitterApi({
  appKey: apiKeys.twitterKeys.consumer_key,
  appSecret: apiKeys.twitterKeys.consumer_secret,
  accessToken: apiKeys.twitterKeys.access_token_key,
  accessSecret: apiKeys.twitterKeys.access_token_secret,
});

const params = process.argv;

switch (params[2]) {
  case "my-tweets":
    getTweets();
    break;
  case "spotify-this-song":
    spotifyIt(params.slice(3).join(" "));
    break;
  case "movie-this":
    grabMovieInfo(params.slice(3).join(" "));
    break;
  case "do-what-it-says":
    followTheText();
    break;
}

async function getTweets() {
  try {
    const timeline = await twitterClient.v1.userTimelineByUsername(
      "dovesnunicorns",
      { count: 20 }
    );
    for (const tweet of timeline.tweets) {
      console.log(tweet.text);
      console.log(tweet.created_at);
    }
  } catch (error) {
    console.log("ERROR: " + error);
  }
}

async function getSpotifyToken() {
  const id = apiKeys.spotifyKeys.id;
  const secret = apiKeys.spotifyKeys.secret;
  const auth = Buffer.from(`${id}:${secret}`).toString("base64");
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!response.ok) {
    throw new Error(`Spotify auth failed: ${response.status}`);
  }
  const data = await response.json();
  return data.access_token;
}

async function spotifyIt(song) {
  if (!song) song = "The Sign Ace of Base";

  try {
    const token = await getSpotifyToken();
    const url =
      "https://api.spotify.com/v1/search?type=track&q=" +
      encodeURIComponent(song);
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      console.log("Error occurred: Spotify search failed");
      return;
    }
    const data = await response.json();
    const songInfo = data.tracks && data.tracks.items && data.tracks.items[0];
    if (!songInfo) {
      console.log("No tracks found.");
      return;
    }
    console.log(songInfo.artists[0].name);
    console.log(songInfo.name);
    console.log(songInfo.album.name);
    console.log(songInfo.preview_url);
  } catch (err) {
    console.log("Error occurred: " + err);
  }
}

async function grabMovieInfo(movie) {
  if (!movie) movie = "Mr. Nobody";

  const queryUrl =
    "https://www.omdbapi.com/?t=" +
    encodeURIComponent(movie) +
    "&y=&plot=short&apikey=40e9cece";

  try {
    const response = await fetch(queryUrl);
    if (!response.ok) return;
    const body = await response.json();
    console.log("Movie: " + body.Title);
    console.log("Release Year: " + body.Year);
    console.log("IMDB Rating: " + body.imdbRating);
    if (body.Ratings && body.Ratings[1]) {
      console.log("Rotten Tomatoes Rating: " + body.Ratings[1].Value);
    }
    console.log("Country Produced: " + body.Country);
    console.log("Language: " + body.Language);
    console.log("Plot: " + body.Plot);
    console.log("Actors: " + body.Actors);
  } catch (error) {
    console.log("ERROR: " + error);
  }
}

function followTheText() {
  fs.readFile("random.txt", "utf8", function (error, data) {
    if (error) {
      return console.log(error);
    }

    const dataArr = data.split(",");

    if (dataArr[0] === "spotify-this-song") {
      spotifyIt(dataArr[1]);
    } else {
      grabMovieInfo(dataArr[1]);
    }
  });
}
