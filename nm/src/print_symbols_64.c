/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** print_symbols
*/

#include "../include/my_nm.h"

static void print_symbol_type(Elf64_Shdr *shdr, Elf64_Sym *sym, char *strtab)
{
    char type = get_symbol_type_64(sym, shdr);

    if (type != 'U' && type != 'w' && type != 'v' && type != 'W' && type != 'V'
        && check_sym_name(&strtab[sym->st_name]) == true)
        printf("%016lx %c %s\n", sym->st_value, type, &strtab[sym->st_name]);
    else if (check_sym_name(&strtab[sym->st_name]) == true)
        printf("%16c %c %s\n", ' ', type, &strtab[sym->st_name]);
    else
        return;
}

static int compare_symbol_infos(const void *a, const void *b)
{
    const SymbolInfo *info_a = a;
    const SymbolInfo *info_b = b;
    const char *name_a = info_a->strtab + info_a->sym->st_name;
    const char *name_b = info_b->strtab + info_b->sym->st_name;
    int rank_a = symbol_prefix_rank(name_a);
    int rank_b = symbol_prefix_rank(name_b);
    int alpha_order = strcmp(name_a, name_b);

    if (rank_a != rank_b)
        return rank_a - rank_b;
    if (alpha_order != 0)
        return alpha_order;
    if (info_a->sym->st_value != info_b->sym->st_value)
        return (info_a->sym->st_value > info_b->sym->st_value) ? 1 : -1;
    return 0;
}

void print_symbols_64(Elf_File *elf_file, int num_symbols
    , Elf64_Sym *symtab, char *strtab)
{
    SymbolInfo *infos = malloc(num_symbols * sizeof(SymbolInfo));

    for (int i = 0; i < num_symbols; i++) {
        infos[i].sym = &symtab[i];
        infos[i].strtab = strtab;
    }
    qsort(infos, num_symbols, sizeof(SymbolInfo), compare_symbol_infos);
    for (int i = 0; i < num_symbols; i++) {
        if (ELF64_ST_TYPE(infos[i].sym->st_info) != STT_FILE)
            print_symbol_type(elf_file->shdr64, infos[i].sym, strtab);
    }
    free(infos);
}
