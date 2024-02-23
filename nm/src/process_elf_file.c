/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** process_elf_file
*/

#include "../include/my_nm.h"

int process_elf_file(void *file_memory)
{
    if (is_elf_file(file_memory) == false) {
        printf("Le fichier n'est pas un fichier ELF.\n");
        return 84;
    }

    unsigned char *ident = (unsigned char *)file_memory;
    if (ident[EI_CLASS] == ELFCLASS32) {
        return handle_elf_32(file_memory);
    } else if (ident[EI_CLASS] == ELFCLASS64) {
        return handle_elf_64(file_memory);
    } else {
        printf("Format ELF inconnu.\n");
    }
    return 84;
}
