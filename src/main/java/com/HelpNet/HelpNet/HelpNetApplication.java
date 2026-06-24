package com.HelpNet.HelpNet;

// responsável por iniciar
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication; //autoconfigura API, banco,componentes..
import org.springframework.boot.autoconfigure.domain.EntityScan; //cuida das minhas entidades
import org.springframework.data.jpa.repository.config.EnableJpaRepositories; // procura meus repositorys

//referencia onde burcar arquivos
@SpringBootApplication(scanBasePackages = {"com.helpnet", "com.HelpNet"})
@EnableJpaRepositories(basePackages = "com.helpnet.repository")
@EntityScan(basePackages = "com.helpnet.model")

//aqui inicia, porta de entrada
public class HelpNetApplication {
	public static void main(String[] args) {
		SpringApplication.run(HelpNetApplication.class, args);
	}
}