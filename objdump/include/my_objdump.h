/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** my_objdump
*/

#pragma once

#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <fcntl.h>
#include <unistd.h>
#include <elf.h>
#include <sys/mman.h>
#include <sys/stat.h>
#define EM_AARCH64 183


typedef struct my_objdump_s {
    char *flags;
    int fd;
    char *filename;
    void *file_memory;
    struct stat file_stat;
    char **files_path;
} my_objdump_t;

int main(int ac, char **av);
my_objdump_t *init_my_objdump(int ac, char **av);
void destroy_my_objdump(my_objdump_t *objdump);

int print_help(void);
char *get_flags(int ac, char **av);
char **get_files_path(int ac, char **av);
int my_strlen(char const *str);

int my_objdump(char *filename, my_objdump_t *objdump);

bool is_elf_file(void *file_memory);
struct stat get_file_stat(int file);
void *get_file_memory(int file);

void display_file_headers(my_objdump_t *objdump);
void display_section_contents(my_objdump_t *objdump);
