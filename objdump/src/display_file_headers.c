/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** display_file_headers
*/

#include "../include/my_objdump.h"

const char *get_architecture_name(uint16_t e_machine)
{
    switch (e_machine) {
        case EM_AARCH64:
            return "aarch64";
        default:
            return "unknown";
    }
}

void display_file_headers(my_objdump_t *objdump)
{
    Elf64_Ehdr *header = (Elf64_Ehdr *)objdump->file_memory;

    printf("\n%s:\tfile format elf64-%s%s\n", objdump->filename, "little"
        , get_architecture_name(header->e_machine));
    printf("architecture: %s\n", get_architecture_name(header->e_machine));
    printf("start address: 0x%016lx\n", header->e_entry);
}
