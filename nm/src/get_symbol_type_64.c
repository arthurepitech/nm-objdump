/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** get_symbol_type_64
*/

#include "../include/my_nm.h"

SymTypTab_t LOCAL_SYMTYP_TAB[] = {
    { STT_NOTYPE, SHT_PROGBITS, 0, 'n' },
    { STT_NOTYPE, SHT_PROGBITS, 2, 'r' },
    { STT_NOTYPE, SHT_PROGBITS, 50, 'r' },
    { STT_NOTYPE, SHT_PROGBITS, 3, 'd' },
    { STT_NOTYPE, SHT_PROGBITS, 6, 't' },
    { STT_NOTYPE, SHT_NOBITS, 3, 'b' },
    { STT_OBJECT, SHT_DYNAMIC, 3, 'd' },
    { STT_OBJECT, SHT_NOTE, 2, 'r' },
    { STT_OBJECT, SHT_FINI_ARRAY, 3, 't' },
    { STT_OBJECT, SHT_INIT_ARRAY, 3, 't' },
    { STT_OBJECT, SHT_PROGBITS, 0, 'n' },
    { STT_OBJECT, SHT_PROGBITS, 2, 'r' },
    { STT_OBJECT, SHT_PROGBITS, 50, 'r' },
    { STT_OBJECT, SHT_PROGBITS, 3, 'd' },
    { STT_OBJECT, SHT_NOBITS, 3, 'b' },
    { STT_FUNC, SHT_PROGBITS, 6, 't' },
    { STT_TLS, SHT_PROGBITS, 1027, 'd' },
    { STT_TLS, SHT_NOBITS, 1027, 'b' },
    { STT_LOOS, SHT_PROGBITS, 6, 'i' }
};

SymTypTab_t GLOBAL_TYP_TAB[] = {
    { STT_NOTYPE, SHT_PROGBITS, 3, 'D' },
    { STT_OBJECT, SHT_PROGBITS, 3, 'D' },
    { STT_OBJECT, SHT_PROGBITS, 2, 'R' },
    { STT_OBJECT, SHT_NOBITS, 3, 'B' },
    { STT_NOTYPE, SHT_NOBITS, 3, 'B' },
    { STT_FUNC, SHT_NULL, 0, 'U' },
    { STT_FUNC, SHT_PROGBITS, 6, 'T' },
    { STT_LOOS, SHT_PROGBITS, 6, 'i' }
};

static char get_global(Elf64_Sym *sym, Elf64_Shdr *shdr)
{
    for (int i = 0; i < 7; i++)
        if (shdr[sym->st_shndx].sh_type == GLOBAL_TYP_TAB[i].sht
            && shdr[sym->st_shndx].sh_flags == GLOBAL_TYP_TAB[i].flag
            && ELF64_ST_TYPE(sym->st_info) == GLOBAL_TYP_TAB[i].stt)
            return (GLOBAL_TYP_TAB[i].type);
    return ('U');
}

static char get_local(Elf64_Sym *sym, Elf64_Shdr *shdr)
{
    for (int i = 0; i < 20; i++) {
        if (shdr[sym->st_shndx].sh_type == LOCAL_SYMTYP_TAB[i].sht &&
        shdr[sym->st_shndx].sh_flags == LOCAL_SYMTYP_TAB[i].flag &&
        ELF64_ST_TYPE(sym->st_info) == LOCAL_SYMTYP_TAB[i].stt)
            return (LOCAL_SYMTYP_TAB[i].type);
    }
    return ('t');
}

char get_symbol_type_64(Elf64_Sym *sym, Elf64_Shdr *shdr)
{
    if (ELF64_ST_BIND(sym->st_info) == STB_LOCAL) {
        return (get_local(sym, shdr));
    }
    if (ELF64_ST_BIND(sym->st_info) == STB_GLOBAL) {
        return (get_global(sym, shdr));
    }
    if (ELF64_ST_BIND(sym->st_info) == STB_WEAK) {
        if (ELF64_ST_TYPE(sym->st_info) == STT_OBJECT)
            return (sym->st_shndx != SHN_UNDEF ? 'V' : 'v');
        return (sym->st_shndx != SHN_UNDEF ? 'W' : 'w');
    }
    return ('?');
}
