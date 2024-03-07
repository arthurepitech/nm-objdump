/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** my_objdump
*/

#pragma once

#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct my_objdump_s {
    char *flags;
    int fd;
} my_objdump_t;

int main(int ac, char **av);
my_objdump_t *init_my_objdump(int ac, char **av);
void destroy_my_objdump(my_objdump_t *objdump);

int print_help(void);
char *get_flags(int ac, char **av);
int my_strlen(char const *str);

int my_objdump(char *filename);
