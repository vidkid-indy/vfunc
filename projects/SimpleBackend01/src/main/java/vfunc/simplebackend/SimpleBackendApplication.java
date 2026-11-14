// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/** SimpleBackend01: the back end of SimpleFrontend01. It also serves the files of the front end (same origin). */
@SpringBootApplication
@ConfigurationPropertiesScan
public class SimpleBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(SimpleBackendApplication.class, args);
    }
}
