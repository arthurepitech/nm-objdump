/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** my_nm: lists the symbols of ELF files, like GNU nm
*/

#ifndef MY_NM_H_
    #define MY_NM_H_

    #include <stdbool.h>
    #include <stddef.h>
    #include "elf_reader.h"

    #define EXIT_ERROR 84

typedef struct nm_symbol_s {
    const char *name;
    uint64_t value;
    uint64_t order;
    char type;
} nm_symbol_t;

typedef struct nm_symbol_list_s {
    nm_symbol_t *items;
    size_t count;
} nm_symbol_list_t;

int nm_path(const char *path, bool show_name);
int nm_buffer(const char *name, const uint8_t *data, size_t size,
    bool show_name);
int nm_elf(const char *name, const uint8_t *data, size_t size);

char symbol_type(const elf_file_t *elf, const elf_symbol_t *symbol);

bool collect_symbols(const elf_file_t *elf, const elf_section_t *symtab,
    nm_symbol_list_t *list);
void sort_symbols(nm_symbol_list_t *list);
void print_symbols(const nm_symbol_list_t *list, bool is_64);

#endif /* !MY_NM_H_ */
