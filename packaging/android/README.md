# TRIBO para Android

O aplicativo Android abre a interface do TRIBO em uma WebView e usa as contas, os personagens e o multiplayer do servidor indicado. É compatível com Android 8.0 ou superior. Para abrir o mapa, o dispositivo precisa alcançar um servidor TRIBO ativo.

## Testar com o PC Windows

Dentro da pasta `TRIBO\jogo` do pacote Windows RC4, rode no PowerShell:

```powershell
$env:TRIBO_MULTIPLAYER = '1'
$env:TRIBO_HOST = '0.0.0.0'
$env:PORT = '3010'
$env:TRIBO_DB = "$env:LOCALAPPDATA\TRIBO\teste-multiplayer.sqlite"
.\node.exe .\server\index.js
```

Mantenha essa janela aberta. Com o celular na mesma rede do PC, instale o [APK de teste](downloads/TRIBO-Android-RC4.apk). Abra o app, informe `http://` seguido do IPv4 do PC e de `:3010`, depois toque em **Jogar**. Para ver o IPv4 do PC, rode `ipconfig` em outra janela. Se o Firewall do Windows pedir acesso, permita para a rede privada. A configuração acima usa o banco do teste multiplayer anterior. Acesse com a mesma conta desse servidor para continuar com seu personagem.

Para jogar pela internet, configure o endereço HTTPS do servidor publicado. O app aceita HTTP apenas para endereços IPv4 locais ou de loopback. O endereço é salvo após confirmar que o servidor respondeu. Use **Voltar** do Android para abrir novamente a configuração.

## Compilar

Instale JDK, Android SDK Platform 35, Android SDK Build Tools 35.0.0 e `zip`. Execute o script com Bash em Linux. Use o mesmo keystore para assinar atualizações do aplicativo instalado.

```bash
keytool -genkeypair -storetype PKCS12 -keystore tribo-teste.p12 -alias tribo \
  -keyalg RSA -keysize 2048 -validity 3650 -dname 'CN=TRIBO Android Test'
export ANDROID_HOME=/caminho/do/android-sdk
export TRIBO_ANDROID_KEYSTORE="$PWD/tribo-teste.p12"
read -rsp 'Senha do keystore: ' TRIBO_ANDROID_STORE_PASSWORD
printf '\n'
export TRIBO_ANDROID_STORE_PASSWORD
bash packaging/android/build.sh
unset TRIBO_ANDROID_STORE_PASSWORD
```

O script verifica a validação de endereços e a assinatura e gera `dist-android/TRIBO-Android-RC4.apk`. O arquivo de teste incluído no repositório está assinado para instalação manual. A publicação na Google Play requer uma assinatura de distribuição e um Android App Bundle.
