// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.config;

import java.nio.file.Path;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Serves the front end from the same origin (so the session cookie is first-party and no CORS is needed).
 * Only these roots are mapped, and SecurityConfig.PUBLIC_FILES lets through only the files a page needs:
 * not README, not test/, not internal/.
 */
@Configuration
public class StaticFilesConfig implements WebMvcConfigurer {

    private final String root;

    public StaticFilesConfig(AppProperties properties) {
        this.root = Path.of(properties.staticRoot()).toAbsolutePath().normalize().toUri().toString();
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/projects/SimpleFrontend01/**").addResourceLocations(root + "projects/SimpleFrontend01/");
        registry.addResourceHandler("/layer1/dist/**").addResourceLocations(root + "layer1/dist/");
        registry.addResourceHandler("/layer1/css/**").addResourceLocations(root + "layer1/css/");
        registry.addResourceHandler("/layer2/dist/**").addResourceLocations(root + "layer2/dist/");
        registry.addResourceHandler("/layer3/dist/**").addResourceLocations(root + "layer3/dist/");
    }

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        // "?mode=http": the page talks to this server (without it the page would use its mock server)
        registry.addRedirectViewController("/", "/projects/SimpleFrontend01/?mode=http");
        registry.addViewController("/projects/SimpleFrontend01/").setViewName("forward:/projects/SimpleFrontend01/index.html");
    }
}
