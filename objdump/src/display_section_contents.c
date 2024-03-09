/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** display_section_contents
*/

#include "../include/my_objdump.h"

char is_printable(unsigned char c)
{
    if (c >= 32 && c <= 126)
        return c;
    return '.';
}

void print_hexa(unsigned char *secContent, Elf64_Shdr *shdr, int i, uint64_t j)
{
    for (uint64_t k = 0; k < 16; k++) {
        if (j + k < shdr[i].sh_size) {
            printf("%02x", secContent[j + k]);
        } else {
            printf("  ");
        }
        if ((k + 1) % 4 == 0)
            printf(" ");
    }
}

void print_ascii(unsigned char *secContent
    , Elf64_Shdr *shdr, int i, uint64_t j)
{
    for (uint64_t k = 0; k < 16; k++) {
        if (j + k < shdr[i].sh_size)
            printf("%c", is_printable(secContent[j + k]));
    }
}

void print_section(my_objdump_t *objdump
    , Elf64_Shdr *shdr, char *strTab, int i)
{
    unsigned char *secContent =
        (unsigned char *)objdump->file_memory + shdr[i].sh_offset;

    printf("Contents of section %s:\n", &strTab[shdr[i].sh_name]);
    for (uint64_t j = 0; j < shdr[i].sh_size; j += 16) {
        printf(" %04lx ", shdr[i].sh_addr + j);
        print_hexa(secContent, shdr, i, j);
        printf(" ");
        print_ascii(secContent, shdr, i, j);
        printf("\n");
    }
}

void display_section_contents(my_objdump_t *objdump)
{
    Elf64_Ehdr *ehdr = (Elf64_Ehdr *)objdump->file_memory;
    Elf64_Shdr *shdr =
        (Elf64_Shdr *)((char *)objdump->file_memory + ehdr->e_shoff);
    char *strTab =
        (char *)(objdump->file_memory + shdr[ehdr->e_shstrndx].sh_offset);

    for (int i = 0; i < ehdr->e_shnum; i++) {
        if (shdr[i].sh_size == 0)
            continue;
        print_section(objdump, shdr, strTab, i);
    }
}
