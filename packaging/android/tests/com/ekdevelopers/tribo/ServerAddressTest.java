package com.ekdevelopers.tribo;

import java.net.URI;
import java.net.URISyntaxException;

public final class ServerAddressTest {
    public static void main(String[] args) throws Exception {
        expect("https://tribo.example/", ServerAddress.parse("  TRIBO.example  ").toString());
        expect("http://192.168.1.25:3010/", ServerAddress.parse("http://192.168.1.25:3010").toString());
        expect("http://172.31.20.1/", ServerAddress.parse("http://172.31.20.1/").toString());
        expect("http://10.0.2.2/", ServerAddress.parse("http://10.0.2.2").toString());
        expect("https://[::1]:3010/", ServerAddress.parse("https://[::1]:3010").toString());
        for (String address : new String[] {"", "http://public.example", "http://8.8.8.8",
                "http://172.32.20.1", "http://192.168.1.25:99999", "https://tribo.example:0",
                "https://user@tribo.example", "https://tribo.example/?test=1", "https://tribo.example/#fragment",
                "https://tribo.example/api/config", "file:///tmp/app", "/foo://bar"}) {
            try {
                ServerAddress.parse(address);
                throw new AssertionError("Endereço inválido aceito: " + address);
            } catch (URISyntaxException expected) {
                // Endereços fora das origens suportadas devem permanecer inválidos.
            }
        }
        URI server = ServerAddress.parse("https://tribo.example");
        if (!ServerAddress.sameOrigin(server, "https://tribo.example:443/api/config")) {
            throw new AssertionError("A porta HTTPS explícita deve ser equivalente à porta padrão.");
        }
        for (String address : new String[] {"https://tribo.example:444/", "https://user@tribo.example/",
                "https://other.example/", "http://tribo.example/", "file:///app", "https://"}) {
            if (ServerAddress.sameOrigin(server, address)) throw new AssertionError("Origem externa aceita: " + address);
        }
        System.out.println("Endereços e origens do aplicativo validados.");
    }

    private static void expect(String expected, String actual) {
        if (!expected.equals(actual)) throw new AssertionError("Esperado " + expected + ", recebido " + actual);
    }
}
