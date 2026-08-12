import http from "node:http";
import fs from "node:fs/promises";
import path from "path";
import { WebSocketServer } from "ws";
import { redisPublish, redisSubscribe } from "./connection.js";
//create a server
const httpserver = http.createServer(async function (req, res) {
  const indexfile = await fs.readFile(path.resolve("./index.html"), "utf-8");
  res.setHeader("Content-Type", "text/html");
  return res.end(indexfile);
});
// create a websocket server
const wsserver = new WebSocketServer({ server: httpserver });
//declare port variable
const PORT = process.env.PORT ?? 9000;
const REDIS_CHANNEL = "ws-messages";

//create hhttplisten and sucess callback
httpserver.listen(PORT, () => {
  console.log("server is running");
});

redisSubscribe.subscribe(REDIS_CHANNEL);
redisSubscribe.on( 'message' , (channel ,message) => {
    if(channel == REDIS_CHANNEL){
        wsserver.clients.forEach(client => {
            client.send(message.toString());
        });
    }
});

//websocker listren on connection handler
wsserver.on("connection", (websocket) => {
  console.log("Websocket  connection...");
  websocket.on("message", async (data) => {
    console.log(`websoket recv`, data.toString());
    // relay to msg to broker
    console.log(`relaying the msg to redis broker `);
    await redisPublish.publish(REDIS_CHANNEL, data.toString());
  });
});
