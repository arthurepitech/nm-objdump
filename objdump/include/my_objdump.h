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

int main(int ac, char **av);
int print_help(void);
char *get_flags(int ac, char **av);
int my_strlen(char const *str);

int my_objdump(char *filename);
