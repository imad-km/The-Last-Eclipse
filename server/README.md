# The Last Eclipse – multiplayer server

One small Node.js program on one port (**9898**):

| address | what it is |
|---|---|
| `http://185.218.126.87:9898/` | the game itself: you and your friends open this in the browser |
| `ws://185.218.126.87:9898/ws` | the WebSocket the game uses for the lobbies and the games |
| `http://185.218.126.87:9898/health` | a check: shows how many rooms and players are on now |

The server keeps the lobbies (rooms with a 5-letter ID, up to 4 players, and the
difficulty the leader chose: Easy, Medium or Hard) and passes the game messages between
the players of a room. The game itself runs in the browsers: the leader's game moves the
enemies and THE REAPER, the others follow it.

## Put it on your VPS (Ubuntu / Debian)

1. Copy `alexander-server.zip` to the VPS, for example with WinSCP or (from your computer):
   ```
   scp alexander-server.zip root@185.218.126.87:/root/
   ```
2. On the VPS:
   ```
   apt-get update -y && apt-get install -y unzip
   cd /root && unzip -o alexander-server.zip
   cd alexander-server && bash setup.sh
   ```
   `setup.sh` installs Node.js 20 if it is missing, installs the `ws` package, opens port
   9898 in `ufw`, and makes a service called `alexander`. The service starts by itself,
   also after a reboot.
3. Check it on the VPS:
   ```
   curl http://127.0.0.1:9898/health
   ```
   You should see `{"ok":true,"rooms":0,"players":0}`.
4. Open `http://185.218.126.87:9898/` in your browser. If it does not open, open TCP port
   **9898** in your VPS provider's firewall panel too (some providers have one outside the VPS).

## Commands

| what | command |
|---|---|
| see the log (who connects, rooms) | `journalctl -u alexander -f` |
| restart (after you change files) | `sudo systemctl restart alexander` |
| stop | `sudo systemctl stop alexander` |
| start by hand, without the service | `node server.js` (in this folder) |
| another port | `PORT=9999 node server.js` (and change the port in `setup.sh` / the service) |

## Updating the game on the server

The game files are in `public/`. Replace them with the new version of the game, then
`sudo systemctl restart alexander`. Players only need to reload the page.

Check that the NEW server is the one running: `curl http://127.0.0.1:9898/health` must show `"version":3`
(or more). If it shows no version, an old `node server.js` is still running (started by hand) and holds the port:
stop it with `pkill -f "node.*server.js"`, then `sudo systemctl restart alexander`. With an old server the lobby
says "The server is an old version" and Mode (Story / Points) and the chat do not work.

## Playing from the game files on your computer

If you open `index.html` from your computer (not from the server), the game
connects to `ws://185.218.126.87:9898/ws` (the line `NET_SERVER` at the top of `js/08f-net.js`).
Another server can also be given in the address: `index.html?server=ws://1.2.3.4:9898/ws`.

Note: a page opened over `https://` cannot talk to a `ws://` server. Open the game from
`http://185.218.126.87:9898/` (or from the files on your computer).

## Why WebSocket and not UDP

A web page cannot send UDP packets: browsers only allow WebSocket (TCP) and WebRTC.
WebSocket is the simplest fast choice. The game sends small messages (about 20 per
second per player), so a normal VPS handles many rooms at once.
