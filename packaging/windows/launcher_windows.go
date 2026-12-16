package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"time"
	"unsafe"
)

const firstPort = 31765
const lastPort = 31815

var buildID = "tribo-rc4-biomas"
var databaseName = "progresso.sqlite"
var entryPath string

var client = &http.Client{Timeout: 750 * time.Millisecond}
var shellExecute = syscall.NewLazyDLL("shell32.dll").NewProc("ShellExecuteW")
var messageBox = syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")

func openBrowser(url string) error {
	action := syscall.StringToUTF16Ptr("open")
	target := syscall.StringToUTF16Ptr(url)
	code, _, _ := shellExecute.Call(0, uintptr(unsafe.Pointer(action)), uintptr(unsafe.Pointer(target)), 0, 0, 1)
	if code <= 32 {
		return fmt.Errorf("Abra este endereço no navegador: %s", url)
	}
	return nil
}

func probe(url string) bool {
	response, err := client.Get(url + "/api/config")
	if err != nil {
		return false
	}
	defer response.Body.Close()
	var config struct {
		Game         string
		Windows      bool
		WindowsBuild string
	}
	return response.StatusCode == 200 && json.NewDecoder(response.Body).Decode(&config) == nil &&
		config.Game == "tribo" && config.Windows && config.WindowsBuild == buildID
}

func launch() error {
	executable, err := os.Executable()
	if err != nil {
		return err
	}
	root := filepath.Dir(executable)
	runtime := filepath.Join(root, "jogo", "node.exe")
	server := filepath.Join(root, "jogo", "server", "index.js")
	for _, file := range []string{runtime, server} {
		if _, err := os.Stat(file); err != nil {
			return errors.New("Extraia todo o arquivo ZIP antes de abrir Jogar TRIBO.exe.")
		}
	}
	local, err := os.UserCacheDir()
	if err != nil {
		return err
	}
	data := filepath.Join(local, "TRIBO")
	if err := os.MkdirAll(data, 0700); err != nil {
		return err
	}
	logPath := filepath.Join(data, "servidor.log")
	logFile, err := os.OpenFile(logPath, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0600)
	if err != nil {
		return err
	}
	defer logFile.Close()

	for port := firstPort; port <= lastPort; port++ {
		url := fmt.Sprintf("http://127.0.0.1:%d", port)
		if probe(url) {
			return openBrowser(url + entryPath)
		}
		command := exec.Command(runtime, server)
		command.Dir = filepath.Join(root, "jogo")
		command.Env = append(os.Environ(), fmt.Sprintf("PORT=%d", port),
			"TRIBO_HOST=127.0.0.1", "TRIBO_DB="+filepath.Join(data, databaseName),
			"TRIBO_WINDOWS=1", "TRIBO_WINDOWS_BUILD="+buildID, "SUPABASE_URL=", "SUPABASE_PUBLIC_KEY=", "DATABASE_URL=")
		command.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
		command.Stdout, command.Stderr = logFile, logFile
		if err := command.Start(); err != nil {
			return fmt.Errorf("O jogo não conseguiu iniciar. %w", err)
		}

		done := make(chan error, 1)
		go func() { done <- command.Wait() }()
		deadline := time.Now().Add(8 * time.Second)
		for time.Now().Before(deadline) {
			if probe(url) {
				return openBrowser(url + entryPath)
			}
			select {
			case <-done:
				deadline = time.Now()
			case <-time.After(150 * time.Millisecond):
			}
		}
		_ = command.Process.Kill()
	}
	return fmt.Errorf("O servidor do jogo não respondeu. Consulte %s", logPath)
}

func main() {
	if err := launch(); err != nil {
		message := syscall.StringToUTF16Ptr(err.Error())
		title := syscall.StringToUTF16Ptr("TRIBO")
		messageBox.Call(0, uintptr(unsafe.Pointer(message)), uintptr(unsafe.Pointer(title)), 0x10)
	}
}
