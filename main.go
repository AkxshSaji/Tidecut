package main

import (
	"embed"
	"encoding/json"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"sync/atomic"
	"time"
)

//go:embed web
var assets embed.FS
var digits = regexp.MustCompile("^[0-9]+$")
var username = regexp.MustCompile("^[A-Za-z0-9_.]{1,30}$")

func discovery(w http.ResponseWriter, r *http.Request) {
	var q struct{ User, Target, Token string }
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 8192)).Decode(&q) != nil || !digits.MatchString(q.User) || !username.MatchString(q.Target) || q.Token == "" {
		http.Error(w, "Check Instagram ID, token and handle", 400)
		return
	}
	fields := "business_discovery.username(" + q.Target + "){media.limit(50){caption,media_product_type,permalink,timestamp,like_count,comments_count}}"
	req, _ := http.NewRequest("GET", "https://graph.facebook.com/v27.0/"+q.User+"?fields="+url.QueryEscape(fields), nil)
	req.Header.Set("Authorization", "Bearer "+q.Token)
	c := http.Client{Timeout: 20 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	res, e := c.Do(req)
	if e != nil {
		http.Error(w, "Cannot reach Meta", 502)
		return
	}
	defer res.Body.Close()
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(res.StatusCode)
	io.Copy(w, io.LimitReader(res.Body, 4000000))
}
func main() {
	l, e := net.Listen("tcp4", "127.0.0.1:0")
	if e != nil {
		panic(e)
	}
	host := l.Addr().String()
	origin := "http://" + host
	var beat atomic.Int64
	beat.Store(time.Now().Unix())
	sub, _ := fs.Sub(assets, "web")
	files := http.FileServer(http.FS(sub))
	go http.Serve(l, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != host || r.Method == "POST" && r.Header.Get("Origin") != origin {
			http.Error(w, "Forbidden", 403)
			return
		}
		w.Header().Set("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self' https://www.googleapis.com; frame-ancestors 'none'; base-uri 'none'")
		w.Header().Set("Cache-Control", "no-store")
		if r.Method == "POST" {
			if r.URL.Path == "/meta" {
				discovery(w, r)
			} else if r.URL.Path == "/ping" {
				beat.Store(time.Now().Unix())
			}
			return
		}
		if filepath.Ext(r.URL.Path) == ".js" {
			w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
		}
		files.ServeHTTP(w, r)
	}))
	fmt.Println(origin)
	if runtime.GOOS == "windows" {
		opened := false
		for _, key := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
			p := filepath.Join(os.Getenv(key), "Microsoft", "Edge", "Application", "msedge.exe")
			if filepath.IsAbs(p) && exec.Command(p, "--app="+origin).Start() == nil {
				opened = true
				break
			}
		}
		if !opened {
			exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", origin).Start()
		}
	}
	for time.Now().Unix()-beat.Load() < 300 {
		time.Sleep(10 * time.Second)
	}
}
