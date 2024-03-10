/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** open_file
*/

#include <fcntl.h>
#include <stdio.h>

int open_file(char *filepath)
{
    int file = open(filepath, O_RDONLY);

    if (file < 0) {
        dprintf(2, "'%s' No such file\n", filepath);
        return -1;
    }
    return file;
}
