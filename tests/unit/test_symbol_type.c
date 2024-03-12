/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Every nm type letter, checked on tests/fixtures/src/symbols.c
*/

#include <string.h>
#include "my_nm.h"
#include "fixtures.h"

static char type_of(const char *wanted)
{
    file_buffer_t buffer = load_fixture(FIXTURE("symbols.o"));
    elf_file_t elf;
    elf_section_t symtab;
    nm_symbol_list_t list = {NULL, 0};
    uint32_t index = 0;
    char type = '\0';

    cr_assert(elf_open(&elf, buffer.data, buffer.size));
    cr_assert(elf_find_symtab(&elf, &index));
    cr_assert(elf_section(&elf, index, &symtab));
    cr_assert(collect_symbols(&elf, &symtab, &list));
    for (size_t i = 0; i < list.count; i++)
        if (strcmp(list.items[i].name, wanted) == 0)
            type = list.items[i].type;
    free(list.items);
    file_buffer_free(&buffer);
    return type;
}

Test(symbol_type, text_data_and_bss)
{
    cr_assert_eq(type_of("text_global"), 'T');
    cr_assert_eq(type_of("text_local"), 't');
    cr_assert_eq(type_of("data_global"), 'D');
    cr_assert_eq(type_of("data_local"), 'd');
    cr_assert_eq(type_of("bss_local"), 'b');
    cr_assert_eq(type_of("rodata_global"), 'R');
    cr_assert_eq(type_of("rodata_local"), 'r');
    cr_assert_eq(type_of("tls_global"), 'D');
}

Test(symbol_type, special_symbols)
{
    cr_assert_eq(type_of("common_symbol"), 'C');
    cr_assert_eq(type_of("absolute_symbol"), 'A');
    cr_assert_eq(type_of("indirect_function"), 'i');
    cr_assert_eq(type_of("undefined_function"), 'U');
}

Test(symbol_type, weak_symbols)
{
    cr_assert_eq(type_of("weak_function"), 'W');
    cr_assert_eq(type_of("weak_object"), 'V');
    cr_assert_eq(type_of("weak_undefined"), 'w');
}

Test(sort_symbols, sorts_by_name_then_by_table_order)
{
    nm_symbol_t items[] = {
        {"b", 0, 1, 'T'}, {"_a", 0, 2, 'T'}, {"B", 0, 3, 'T'},
        {"b", 0, 0, 't'},
    };
    nm_symbol_list_t list = {items, 4};

    sort_symbols(&list);
    cr_assert_str_eq(items[0].name, "B");
    cr_assert_str_eq(items[1].name, "_a");
    cr_assert_eq(items[2].order, 0);
    cr_assert_eq(items[3].order, 1);
}
