/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** is_elf_file
*/

#include "../include/my_objdump.h"

bool is_elf_file(void *file_memory)
{
    unsigned char *ident = (unsigned char *)file_memory;

    if (ident[EI_MAG0] != ELFMAG0 || ident[EI_MAG1] != ELFMAG1 ||
        ident[EI_MAG2] != ELFMAG2 || ident[EI_MAG3] != ELFMAG3) {
        return false;
    }
    return true;
}
