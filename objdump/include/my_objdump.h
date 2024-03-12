/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** my_objdump: file header (-f) and section contents (-s) of ELF files
*/

#ifndef MY_OBJDUMP_H_
    #define MY_OBJDUMP_H_

    #include <stdbool.h>
    #include <stdio.h>
    #include "elf_reader.h"

    #define EXIT_ERROR 84

typedef struct objdump_options_s {
    bool file_headers;
    bool full_contents;
    const char **files;
    int file_count;
} objdump_options_t;

typedef enum options_status_e {
    OPTIONS_RUN,
    OPTIONS_HELP,
    OPTIONS_ERROR
} options_status_t;

options_status_t parse_options(int argc, char **argv,
    objdump_options_t *options);
void print_usage(FILE *stream);

int objdump_path(const char *path, const objdump_options_t *options);
int objdump_buffer(const char *name, const uint8_t *data, size_t size,
    const objdump_options_t *options);

const char *format_name(const elf_file_t *elf);
const char *architecture_name(const elf_file_t *elf);
void print_file_header(const elf_file_t *elf);
void print_section_contents(const elf_file_t *elf);

#endif /* !MY_OBJDUMP_H_ */
