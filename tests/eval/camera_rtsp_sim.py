"""Giả lập camera IP: phát ảnh/video thành luồng RTSP để thử tính năng mã kết nối khi chưa có camera thật.

  python tests/eval/camera_rtsp_sim.py --user admin --password test123 \
      CAM-TD-01=frontend/public/images/toa-trong-dong/06-cau-thang-xoan.jpg

Địa chỉ: rtsp://admin:test123@127.0.0.1:8554/CAM-TD-01 . Chỉ nghe trên máy này, dùng để thử nghiệm.
"""

import argparse
import base64
import re
import socket
import socketserver
import subprocess
import threading

SDP = ("v=0\r\no=- 0 0 IN IP4 127.0.0.1\r\ns=SmartMuseum\r\nc=IN IP4 0.0.0.0\r\nt=0 0\r\n"
       "m=video 0 RTP/AVP 96\r\na=rtpmap:96 H264/90000\r\na=fmtp:96 packetization-mode=1\r\n"
       "a=control:trackID=0\r\n")


class Handler(socketserver.StreamRequestHandler):
    def reply(self, seq, status="200 OK", headers="", body=""):
        extra = f"Content-Length: {len(body)}\r\n" if body else ""
        self.wfile.write(f"RTSP/1.0 {status}\r\nCSeq: {seq}\r\n{headers}{extra}\r\n{body}".encode())

    def handle(self):
        self.process = None
        try:
            self.serve()
        except OSError:
            pass
        finally:
            if self.process:
                self.process.kill()

    def serve(self):
        while True:
            first = self.rfile.read(1)
            if not first:
                return
            if first == b"$":  # RTCP từ máy khách
                head = self.rfile.read(3)
                self.rfile.read(int.from_bytes(head[1:], "big"))
                continue
            lines = [(first + self.rfile.readline()).decode().strip()]
            while line := self.rfile.readline().decode().strip():
                lines.append(line)
            method, url = lines[0].split()[:2]
            headers = {k.lower(): v.strip() for k, v in (h.split(":", 1) for h in lines[1:])}
            seq = headers.get("cseq", "0")
            name = re.sub(r"^rtsp://[^/]*/", "", url).split("/")[0]
            if method == "OPTIONS":
                self.reply(seq, headers="Public: OPTIONS, DESCRIBE, SETUP, PLAY, TEARDOWN\r\n")
            elif self.server.auth and headers.get("authorization") != self.server.auth:
                self.reply(seq, "401 Unauthorized", 'WWW-Authenticate: Basic realm="camera"\r\n')
            elif name not in self.server.sources:
                self.reply(seq, "404 Not Found")
            elif method == "DESCRIBE":
                self.reply(seq, headers=f"Content-Base: {url}/\r\nContent-Type: application/sdp\r\n", body=SDP)
            elif method == "SETUP":
                self.reply(seq, headers="Transport: RTP/AVP/TCP;unicast;interleaved=0-1\r\nSession: 1\r\n")
            elif method == "PLAY":
                self.reply(seq, headers="Session: 1\r\n")
                threading.Thread(target=self.play, args=(self.server.sources[name],), daemon=True).start()
            else:
                self.reply(seq)
                if method == "TEARDOWN":
                    return

    def play(self, source):
        udp = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        udp.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 4_000_000)
        udp.bind(("127.0.0.1", 0))
        udp.settimeout(10)
        still = source.lower().endswith((".jpg", ".jpeg", ".png", ".webp"))
        # Ảnh tĩnh được lia nhẹ để khung hình thay đổi như camera thật.
        view = ("scale=1400:-2,crop=1280:720:(iw-1280)/2*(1+sin(t)):(ih-720)/2" if still
                else "scale=1280:-2")
        self.process = subprocess.Popen(
            ["ffmpeg", "-loglevel", "error", "-re", *(["-loop", "1"] if still else ["-stream_loop", "-1"]),
             "-i", source, "-an", "-vf", view, "-r", "15", "-c:v", "libx264", "-preset", "ultrafast",
             "-tune", "zerolatency", "-pix_fmt", "yuv420p", "-g", "15", "-payload_type", "96",
             "-f", "rtp", f"rtp://127.0.0.1:{udp.getsockname()[1]}?pkt_size=1200"],
            stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL)
        try:
            while True:
                packet = udp.recv(65536)
                self.connection.sendall(b"$\x00" + len(packet).to_bytes(2, "big") + packet)
        except OSError:
            self.process.kill()
        finally:
            udp.close()


class Server(socketserver.ThreadingTCPServer):
    daemon_threads = True
    allow_reuse_address = False


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("cameras", nargs="+", metavar="TÊN=FILE")
    parser.add_argument("--port", type=int, default=8554)
    parser.add_argument("--user")
    parser.add_argument("--password", default="")
    args = parser.parse_args()
    with Server(("127.0.0.1", args.port), Handler) as server:
        server.sources = dict(c.split("=", 1) for c in args.cameras)
        token = base64.b64encode(f"{args.user}:{args.password}".encode()).decode()
        server.auth = f"Basic {token}" if args.user else None
        for camera in server.sources:
            print(f"rtsp://127.0.0.1:{args.port}/{camera}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
