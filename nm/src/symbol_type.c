/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** The one letter symbol type, decided like GNU binutils does
*/

#include <ctype.h>
#include <string.h>
#include "my_nm.h"

static bool is_debug_section(const char *name)
{
    static const char *const prefixes[] = {
        ".debug", ".zdebug", ".gnu.linkonce.wi.", ".line", ".stab", NULL
    };

    for (size_t i = 0; prefixes[i] != NULL; i++)
        if (strncmp(name, prefixes[i], strlen(prefixes[i])) == 0)
            return true;
    return false;
}

/* Code, then data (read only or writable), then zero filled, then the rest. */
static char section_letter(const elf_file_t *elf, uint16_t index)
{
    elf_section_t section;

    if (!elf_section(elf, index, &section))
        return '?';
    if (section.flags & SHF_EXECINSTR)
        return 't';
    if (section.type == SHT_NOBITS)
        return 'b';
    if (section.flags & SHF_ALLOC)
        return (section.flags & SHF_WRITE) ? 'd' : 'r';
    if (is_debug_section(elf_section_name(elf, &section)))
        return 'N';
    return (section.flags & SHF_WRITE) ? '?' : 'n';
}

static char undefined_letter(uint8_t bind, uint8_t type)
{
    if (bind == STB_WEAK)
        return type == STT_OBJECT ? 'v' : 'w';
    return 'U';
}

char symbol_type(const elf_file_t *elf, const elf_symbol_t *symbol)
{
    uint8_t bind = symbol->info >> 4;
    uint8_t type = symbol->info & 0xf;
    char letter = '?';

    if (symbol->shndx == SHN_COMMON)
        return 'C';
    if (symbol->shndx == SHN_UNDEF)
        return undefined_letter(bind, type);
    if (type == STT_GNU_IFUNC)
        return 'i';
    if (bind == STB_WEAK)
        return type == STT_OBJECT ? 'V' : 'W';
    if (bind == STB_GNU_UNIQUE)
        return 'u';
    if (bind != STB_LOCAL && bind != STB_GLOBAL)
        return '?';
    if (symbol->shndx == SHN_ABS)
        letter = 'a';
    else if (symbol->shndx < SHN_LORESERVE)
        letter = section_letter(elf, symbol->shndx);
    return bind == STB_GLOBAL ? (char)toupper(letter) : letter;
}
