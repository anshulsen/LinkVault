package com.linkvault.service;

public record MetadataHttpResponse(
        int statusCode,
        String contentType,
        String location,
        byte[] body
) {

    public MetadataHttpResponse {
        body = body == null ? new byte[0] : body.clone();
    }

    public byte[] body() {
        return body.clone();
    }
}
