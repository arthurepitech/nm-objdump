/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Collects, sorts and prints the symbols
*/

#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "my_nm.h"

/* Section and file symbols are debugging entries: nm hides them. */
static bool is_listed(const elf_symbol_t *symbol)
{
    uint8_t type = symbol->info & 0xf;

    return type != STT_SECTION && type != STT_FILE;
}

bool collect_symbols(const elf_file_t *elf, const elf_section_t *symtab,
    nm_symbol_list_t *list)
{
    uint64_t total = elf_symbol_count(elf, symtab);
    elf_symbol_t symbol;
    const char *name = NULL;

    list->count = 0;
    list->items = malloc(sizeof(nm_symbol_t) * (size_t)total);
    if (list->items == NULL)
        return false;
    for (uint64_t i = 1; i < total; i++) {
        if (!elf_symbol(elf, symtab, i, &symbol) || !is_listed(&symbol))
            continue;
        name = elf_string(elf, symtab->link, symbol.name);
        list->items[list->count] = (nm_symbol_t){
            name != NULL ? name : "<corrupt>", symbol.value, i,
            symbol_type(elf, &symbol)};
        list->count++;
    }
    return true;
}

/* By name, as GNU nm in the C locale; the table order breaks ties. */
static int compare_symbols(const void *left, const void *right)
{
    const nm_symbol_t *a = left;
    const nm_symbol_t *b = right;
    int by_name = strcmp(a->name, b->name);

    if (by_name != 0)
        return by_name;
    return (a->order > b->order) - (a->order < b->order);
}

void sort_symbols(nm_symbol_list_t *list)
{
    qsort(list->items, list->count, sizeof(nm_symbol_t), compare_symbols);
}

static bool is_undefined(char type)
{
    return type == 'U' || type == 'w' || type == 'v';
}

void print_symbols(const nm_symbol_list_t *list, bool is_64)
{
    int width = is_64 ? 16 : 8;
    const nm_symbol_t *symbol = NULL;

    for (size_t i = 0; i < list->count; i++) {
        symbol = &list->items[i];
        if (is_undefined(symbol->type))
            printf("%*s %c %s\n", width, "", symbol->type, symbol->name);
        else
            printf("%0*" PRIx64 " %c %s\n", width, symbol->value,
                symbol->type, symbol->name);
    }
}
