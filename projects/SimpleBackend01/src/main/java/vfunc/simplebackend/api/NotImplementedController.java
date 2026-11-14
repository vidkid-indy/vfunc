// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.api;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Answers every call of {@link Calls} that has no controller yet with 501. A real controller maps a
 * more specific path and wins over this one; the guard and the access rules run before both.
 */
@RestController
public class NotImplementedController {

    @RequestMapping("/api/**")
    public ResponseEntity<Object> notImplemented() {
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED)
                .body(ApiErrors.body("NOT_IMPLEMENTED", "This call is not implemented yet."));
    }
}
