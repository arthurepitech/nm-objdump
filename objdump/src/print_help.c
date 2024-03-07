/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** print_help
*/

#include "../include/my_objdump.h"

int print_help(void)
{
    printf("Usage: my_objdump [options] <file>\n");
    printf("Display information about the contents of object files.\n");
    printf("Options:\n");
    printf("  -f, --file-headers       Display the contents of the ");
    printf("overall file header\n");
    printf("  -s, --full-contents      Display the full contents of ");
    printf("all sections\n");
    printf("  -h, --help               Display this information\n");
    return 84;
}
