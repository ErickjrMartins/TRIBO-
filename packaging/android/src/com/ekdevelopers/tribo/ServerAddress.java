package com.ekdevelopers.tribo;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

final class ServerAddress {
    private ServerAddress() {}

    static URI parse(String text) throws URISyntaxException {
        String address = text.trim();
        if (!address.contains("://")) address = "https://" + address;
        URI uri = new URI(address);
        String host = uri.getHost();
        String originalScheme = uri.getScheme();
        if (host == null || originalScheme == null || uri.getRawUserInfo() != null || uri.getRawQuery() != null
                || uri.getRawFragment() != null || uri.getPort() == 0 || uri.getPort() > 65535
                || !(uri.getPath().isEmpty() || uri.getPath().equals("/"))) {
            throw new URISyntaxException(address, "Use o endereço inicial do servidor.");
        }
        String scheme = originalScheme.toLowerCase(Locale.ROOT);
        if (!scheme.equals("https") && !(scheme.equals("http") && isLocalIpv4(host))) {
            throw new URISyntaxException(address, "Use HTTPS ou um IP privado na rede local.");
        }
        return new URI(scheme, null, host.toLowerCase(Locale.ROOT), uri.getPort(), "/", null, null);
    }

    static boolean sameOrigin(URI server, String address) {
        try {
            URI uri = new URI(address);
            return server.getScheme().equalsIgnoreCase(uri.getScheme())
                    && server.getHost().equalsIgnoreCase(uri.getHost())
                    && uri.getRawUserInfo() == null && port(server) == port(uri);
        } catch (URISyntaxException e) {
            return false;
        }
    }

    private static int port(URI uri) {
        if (uri.getPort() != -1) return uri.getPort();
        return "https".equalsIgnoreCase(uri.getScheme()) ? 443 : 80;
    }

    private static boolean isLocalIpv4(String host) {
        String[] octets = host.split("\\.");
        if (octets.length != 4) return false;
        int[] numbers = new int[4];
        for (int i = 0; i < numbers.length; i++) {
            if (!octets[i].matches("0|[1-9][0-9]{0,2}")) return false;
            numbers[i] = Integer.parseInt(octets[i]);
            if (numbers[i] > 255) return false;
        }
        return numbers[0] == 10 || numbers[0] == 127
                || (numbers[0] == 192 && numbers[1] == 168)
                || (numbers[0] == 172 && numbers[1] >= 16 && numbers[1] <= 31);
    }
}
