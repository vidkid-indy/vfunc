// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.api;

import org.springframework.http.HttpStatus;

/** A refusal the caller may see: a status, a short code the screen switches on, and a fixed English text. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public ApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public ApiException(int status, String code, String message) {
        this(HttpStatus.valueOf(status), code, message);
    }

    public HttpStatus status() {
        return status;
    }

    public String code() {
        return code;
    }
}
