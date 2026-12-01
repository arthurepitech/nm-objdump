/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Static symbol table (.symtab)
*/

#include "elf_reader.h"

#define SYMBOL_SIZE_32 16
#define SYMBOL_SIZE_64 24

bool elf_find_symtab(const elf_file_t *elf, uint32_t *index)
{
    elf_section_t section;

    for (uint32_t i = 0; i < elf->header.shnum; i++) {
        if (elf_section(elf, i, &section) && section.type == SHT_SYMTAB) {
            *index = i;
            return true;
        }
    }
    return false;
}

uint64_t elf_symbol_count(const elf_file_t *elf, const elf_section_t *table)
{
    uint64_t entry_size = elf->is_64 ? SYMBOL_SIZE_64 : SYMBOL_SIZE_32;

    if (table->entsize != entry_size)
        return 0;
    return table->size / entry_size;
}

bool elf_symbol(const elf_file_t *elf, const elf_section_t *table,
    uint64_t index, elf_symbol_t *out)
{
    uint64_t entry_size = elf->is_64 ? SYMBOL_SIZE_64 : SYMBOL_SIZE_32;
    const uint8_t *raw = elf_section_data(elf, table);

    if (raw == NULL || index >= elf_symbol_count(elf, table))
        return false;
    raw += index * entry_size;
    out->name = read_u32(raw);
    if (elf->is_64) {
        out->info = raw[4];
        out->shndx = read_u16(raw + 6);
        out->value = read_u64(raw + 8);
    } else {
        out->value = read_u32(raw + 4);
        out->info = raw[12];
        out->shndx = read_u16(raw + 14);
    }
    return true;
}
